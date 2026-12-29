import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {validateInventory,classifyResponse,probeSite,runSecurityGuardian,sha} from '../tools/security/site-guardian.mjs';
import {assertGitHubClaims,verifyGitHubActionsOidc,OIDC_AUDIENCE} from '../netlify/functions/_security-guardian-oidc.mjs';
import {validateSecurityGuardianReport} from '../netlify/functions/security-guardian-ingest.mjs';
import {classifyGuardianHeartbeat} from '../portal-v2/modules/security-trust-workspace.js';
import {publicIncidentSummary,syncIncidents} from '../tools/security/security-guardian-incidents.mjs';
const cfg=JSON.parse(readFileSync('config/security-managed-sites.json','utf8'));
const now=Date.parse('2026-11-20T22:00:00Z');
const headers=new Headers({'x-content-type-options':'nosniff','strict-transport-security':'max-age=31536000','x-frame-options':'DENY','cache-control':'private, no-store',
 'content-security-policy':"default-src 'self'; script-src 'self' 'sha256-abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN12345='; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"});
const businessHeaders=new Headers({...Object.fromEntries(headers.entries()),'x-frame-options':'SAMEORIGIN',
 'content-security-policy':"object-src 'none'; base-uri 'self'; frame-ancestors 'self'"});
const fakeResponse=(status,url='https://pw-mo14-1.netlify.app/zaalplanner/',h=headers)=>({status,ok:status>=200&&status<300,url,headers:h,body:null});
test('all 17 owned Netlify sites and both PW routes have strict read-only inventory with no SSRF',()=>{
 assert.equal(validateInventory(cfg).sites.length,18);
 assert.equal(cfg.expected_projects,17);
 for(const s of cfg.sites)assert.match(s.url,/^https:\/\//);
 assert.throws(()=>validateInventory({...cfg,sites:[...cfg.sites,{id:'local',url:'http://localhost/',mode:'standard'}]}),/INCOMPLETE_SECURITY_INVENTORY|INVALID_SITE/);
 assert.throws(()=>validateInventory({...cfg,sites:cfg.sites.slice(1)}),/INCOMPLETE|REQUIRED/);
});
test('cannot quietly drop a project or substitute an attacker-controlled Netlify URL',()=>{
 const dropped=structuredClone(cfg);dropped.sites=dropped.sites.filter(site=>site.id!=='governance-ai');
 assert.throws(()=>validateInventory(dropped),/INCOMPLETE_SECURITY_INVENTORY/);
 const substituted=structuredClone(cfg);substituted.sites.find(site=>site.id==='governance-ai').url='https://attacker-has-control.netlify.app/';
 assert.throws(()=>validateInventory(substituted),/INVALID_SITE_OR_DUPLICATE_INVENTORY/);
 const alternatePath=structuredClone(cfg);alternatePath.sites.find(site=>site.id==='pw-zaalcoach').url='https://pw-mo14-1.netlify.app/untrusted/';
 assert.throws(()=>validateInventory(alternatePath),/INVALID_SITE_OR_DUPLICATE_INVENTORY/);
 const extra=structuredClone(cfg);extra.sites.push({id:'another',url:'https://new-unreviewed.netlify.app/',mode:'standard'});
 assert.throws(()=>validateInventory(extra),/INCOMPLETE_SECURITY_INVENTORY/);
});
test('critical CSP regression fails and protected site may not return public 200',()=>{
 assert.equal(classifyResponse({mode:'coach',url:'https://pw-mo14-1.netlify.app/zaalplanner/'},fakeResponse(200)).status,'VERIFIED');
 assert.equal(classifyResponse({mode:'critical',url:'https://www.bedrijfsgeheugen.nl/'},fakeResponse(200,'https://www.bedrijfsgeheugen.nl/',businessHeaders)).status,'VERIFIED');
 assert.equal(classifyResponse({mode:'protected'},fakeResponse(200)).code,'UNEXPECTED_PUBLIC_ACCESS');
 assert.equal(classifyResponse({mode:'protected'},fakeResponse(401)).status,'VERIFIED');
 assert.equal(classifyResponse({mode:'archive'},fakeResponse(200)).status,'WARN');
 assert.equal(classifyResponse({mode:'critical',url:'https://www.bedrijfsgeheugen.nl/'},fakeResponse(302)).code,'UNVERIFIED_REDIRECT');
 const source=readFileSync('tools/security/site-guardian.mjs','utf8');assert.match(source,/method:'HEAD',redirect:'manual'/);assert.doesNotMatch(source,/redirect:'follow'/);
 const weakened=new Headers(headers);weakened.delete('content-security-policy');
 assert.equal(classifyResponse({mode:'coach'},fakeResponse(200,'https://pw-mo14-1.netlify.app/zaalplanner/',weakened)).status,'FAIL');
});
test('exact historical coach alias validates one permanent hop and destination headers; rejects substitutions',async()=>{
 const site=cfg.sites.find(s=>s.id==='pw-veldcoach'),target=cfg.sites.find(s=>s.id==='pw-zaalcoach').url;
 const alias=(location,status=301)=>fakeResponse(status,site.url,new Headers({location}));
 let calls=[];
 const probe=async(location,status=301,destination=fakeResponse(200,target))=>{
  calls=[];
  return probeSite(site,async(url,options)=>{calls.push(url);assert.equal(options.redirect,'manual');return url===site.url?alias(location,status):destination;});
 };
 for(const location of ['/zaalplanner/',target]){
  assert.equal((await probe(location)).status,'VERIFIED');assert.deepEqual(calls,[site.url,target]);
 }
 for(const location of ['https://attacker.example/zaalplanner/','//pw-mo14-1.netlify.app/zaalplanner/','/zaalplanner/?x=1','/other/']){
  assert.equal((await probe(location)).code,'UNVERIFIED_REDIRECT');assert.deepEqual(calls,[site.url]);
 }
 assert.equal((await probe('/zaalplanner/',302)).status,'WARN');assert.equal(calls.length,1);
 assert.equal((await probe('/zaalplanner/',301,alias('/other/'))).status,'WARN');
 assert.equal((await probe('/zaalplanner/',301,fakeResponse(200,target,new Headers()))).status,'FAIL');
 assert.equal((await probe('/zaalplanner/',301,fakeResponse(200,'https://attacker.example/'))).status,'WARN');
 const unrelated=cfg.sites.find(s=>s.id==='pw-zaalcoach');
 assert.equal((await probeSite(unrelated,async()=>alias('/zaalplanner/'))).status,'WARN');
});
test('all-site report only green with every exact response and all private source paths 404',async()=>{
 const fetcher=async url=>{
  const u=String(url);if(u.includes('/supabase/migrations/')||u.includes('/scripts/')||u.includes('/config/')||u.endsWith('/package.json'))return fakeResponse(404,u,businessHeaders);
  const mode=cfg.sites.find(s=>s.url===u)?.mode;
  if(mode==='protected')return fakeResponse(401,u,headers);
  if(mode==='archive')return fakeResponse(404,u,headers);
  return fakeResponse(200,u,mode==='coach'?headers:businessHeaders);
 };
 const report=await runSecurityGuardian({fetcher,config:cfg,now:new Date(now)});
 assert.equal(report.total,22);
 assert.equal(report.status,'VERIFIED');
 assert.equal(report.failed,0);assert.equal(report.warning,0);
 assert.equal(Date.parse(report.expiresAt)-Date.parse(report.checkedAt),45*60000);
 assert.doesNotThrow(()=>validateSecurityGuardianReport(report,now+1000));
 const leak=await runSecurityGuardian({fetcher:async(u,o)=>u.includes('/scripts/security-operations-proof.mjs')?fakeResponse(200,u,businessHeaders):fetcher(u,o),config:cfg,now:new Date(now)});
 assert.equal(leak.status,'FAIL');
 assert.ok(leak.issues.some(i=>i.code==='PRIVATE_SOURCE_NOT_404'));
 assert.ok(leak.issues.every(i=>/^[0-9a-f]{16}$/.test(i.fingerprint)));
});
test('OIDC pinned to official GitHub Actions main workflow, expiry, issuer, repo and signature',async()=>{
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const jwk=publicKey.export({format:'jwk'});jwk.kid='test-key';jwk.use='sig';
 const t=Math.floor(now/1000),payload={iss:'https://token.actions.githubusercontent.com',aud:OIDC_AUDIENCE,repository:'arthurprinsen-ai/Bedrijfsgeheugen',
  workflow_ref:'arthurprinsen-ai/Bedrijfsgeheugen/.github/workflows/security-operations-proof.yml@refs/heads/main',
  ref:'refs/heads/main',event_name:'schedule',run_id:'123456',repository_id:'1303700955',repository_owner_id:'236997948',sub:'repo:arthurprinsen-ai@236997948/Bedrijfsgeheugen@1303700955:ref:refs/heads/main',iat:t-10,exp:t+120};
 assert.doesNotThrow(()=>assertGitHubClaims(payload,t));
 for(const event_name of ['push','workflow_dispatch','schedule'])assert.doesNotThrow(()=>assertGitHubClaims({...payload,event_name},t));
 for(const changes of [
  {sub:'repo:arthurprinsen-ai/Bedrijfsgeheugen:ref:refs/heads/main'},
  {repository_id:'1303700956'},{repository_owner_id:'236997949'},
  {repository_id:undefined},{repository_owner_id:undefined},
  {sub:'repo:arthurprinsen-ai@236997948/Bedrijfsgeheugen@1303700956:ref:refs/heads/main'},
  {sub:'repo:arthurprinsen-ai@236997949/Bedrijfsgeheugen@1303700955:ref:refs/heads/main'},
  {workflow_ref:'arthurprinsen-ai/Bedrijfsgeheugen/.github/workflows/other.yml@refs/heads/main'},
  {aud:'https://example.invalid'},{event_name:'pull_request'}
 ])assert.throws(()=>assertGitHubClaims({...payload,...changes},t),/UNAUTHORIZED/);
 assert.throws(()=>assertGitHubClaims({...payload,ref:'refs/heads/attacker'},t),/UNAUTHORIZED/);
 assert.throws(()=>assertGitHubClaims({...payload,exp:t-1},t),/UNAUTHORIZED/);
 const base64=s=>Buffer.from(JSON.stringify(s)).toString('base64url');
 const tokenBody=base64({alg:'RS256',kid:'test-key',typ:'JWT'})+'.'+base64(payload);
 const signature=sign('RSA-SHA256',Buffer.from(tokenBody),privateKey).toString('base64url');
 const subject=await verifyGitHubActionsOidc('Bearer '+tokenBody+'.'+signature,{now:t,fetchFn:async()=>({ok:true,json:async()=>({keys:[jwk]})})});
 assert.equal(subject.runId,'123456');
 await assert.rejects(verifyGitHubActionsOidc('Bearer '+tokenBody+'.'+'A'.repeat(signature.length),{now:t,fetchFn:async()=>({ok:true,json:async()=>({keys:[jwk]})})}),/INVALID_OIDC_SIGNATURE/);
});
test('portal indicator blinks only with independently current evidence; stale, WARN and FAIL never green',()=>{
 const observation=(status,expiresAt,proof=true)=>({provider_key:'WEBSITE',control_key:'SECURITY_HEARTBEAT',status,
  evidence_available:proof,observed_at:new Date(now).toISOString(),expires_at:expiresAt});
 const fresh=new Date(now+44*60000).toISOString(),old=new Date(now+46*60000).toISOString();
 assert.equal(classifyGuardianHeartbeat([observation('VERIFIED',fresh)],now+60000).state,'verified');
 assert.equal(classifyGuardianHeartbeat([observation('VERIFIED',old)],now+47*60000).state,'stale');
 assert.equal(classifyGuardianHeartbeat([observation('VERIFIED',fresh,false)],now+60000).state,'stale');
 assert.equal(classifyGuardianHeartbeat([observation('WARN',fresh)],now+60000).state,'review');
 assert.equal(classifyGuardianHeartbeat([observation('FAIL',fresh)],now+60000).state,'incident');
 assert.equal(classifyGuardianHeartbeat([],now).state,'unknown');
});
test('ingest rejects forged green status and incomplete site sets',async()=>{
 const good=await runSecurityGuardian({config:cfg,now:new Date(now),fetcher:async url=>{
  const u=String(url), mode=cfg.sites.find(s=>s.url===u)?.mode;
  if(!mode||mode==='archive')return fakeResponse(404,u,headers);
  if(mode==='protected')return fakeResponse(401,u,headers);
  return fakeResponse(200,u,mode==='coach'?headers:businessHeaders);
 }});
 assert.doesNotThrow(()=>validateSecurityGuardianReport(good,now+1000));
 assert.throws(()=>validateSecurityGuardianReport({...good,verified:21},now+1000));
 assert.throws(()=>validateSecurityGuardianReport({...good,expiresAt:new Date(now+86400000).toISOString()},now+1000));
});

test('receiver binds every canonical probe identity and incident against the original evidence',async()=>{
 const fetcher=async url=>{
  const u=String(url), mode=cfg.sites.find(s=>s.url===u)?.mode;
  if(!mode)return fakeResponse(404,u,businessHeaders);
  if(mode==='protected')return fakeResponse(401,u,headers);
  if(mode==='archive')return fakeResponse(404,u,headers);
  return fakeResponse(200,u,mode==='coach'?headers:businessHeaders);
 };
 const good=await runSecurityGuardian({fetcher,config:cfg,now:new Date(now)});
 assert.doesNotThrow(()=>validateSecurityGuardianReport(good,now+1000));
 const substitute=structuredClone(good);substitute.sites.find(s=>s.id==='governance-ai').id='unreviewed-site';
 assert.throws(()=>validateSecurityGuardianReport(substitute,now+1000));
 const missing=structuredClone(good);const privateRows=missing.sites.filter(s=>s.code==='PRIVATE_SOURCE_HIDDEN');
 Object.assign(privateRows[1],privateRows[0]);
 assert.throws(()=>validateSecurityGuardianReport(missing,now+1000));
 const absent=structuredClone(good);delete absent.sites[0].probeId;
 assert.throws(()=>validateSecurityGuardianReport(absent,now+1000));
 const bad=await runSecurityGuardian({fetcher:async(u,o)=>String(u).includes('/scripts/security-operations-proof.mjs')||String(u).endsWith('/package.json')?fakeResponse(200,String(u),businessHeaders):fetcher(u,o),config:cfg,now:new Date(now)});
 assert.equal(bad.failed,2);assert.doesNotThrow(()=>validateSecurityGuardianReport(bad,now+1000));
 for(const field of ['fingerprint','siteHash','code']){
  const altered=structuredClone(bad);altered.issues[0][field]=field==='code'?'PROBE_UNAVAILABLE':'0123456789abcdef';
  assert.throws(()=>validateSecurityGuardianReport(altered,now+1000));
 }
 const duplicate=structuredClone(bad);duplicate.issues[1]={...duplicate.issues[0]};
 assert.throws(()=>validateSecurityGuardianReport(duplicate,now+1000));
});

test('incident handoffs are sanitized, bounded, fingerprint-deduplicated and never auto-close',async()=>{
 const issue={fingerprint:sha('example:unsafe'),severity:'HIGH',siteHash:sha('private-site-name'),code:'PRIVATE_SOURCE_NOT_404'};
 const publicText=publicIncidentSummary(issue,{repository:'arthurprinsen-ai/Bedrijfsgeheugen',runId:'1234'});
 assert.match(publicText.body,/Original|original|Engineering/);
 assert.ok(!publicText.body.includes('private-site-name'));
 assert.ok(!publicText.body.includes('PRIVATE_SOURCE_NOT_404'));
 const calls=[];
 const call=args=>{calls.push(args);if(args[0]==='issue'&&args[1]==='list')return JSON.stringify([]);return '';};
 const report={issues:[issue,issue]};
 const result=await syncIncidents(report,{runId:'1234',repo:'arthurprinsen-ai/Bedrijfsgeheugen',call});
 assert.equal(result.created,1);
 assert.ok(calls.some(a=>a[0]==='issue'&&a[1]==='create'));
 assert.ok(!calls.some(a=>a[0]==='issue'&&a[1]==='close'));
});
test('security agent remains one of 14 originals and only existing workflow owns monitoring cadence',()=>{
 const team=readFileSync('platform/agents/agent-team.mjs','utf8');
 const workflow=readFileSync('.github/workflows/security-operations-proof.yml','utf8');
 assert.equal((team.match(/id:'agent-security'/g)||[]).length,1);
 assert.match(team,/monitor-all-authorized-managed-sites-every-15-minutes-in-original-security-operations-workflow/);
 assert.match(team,/require-exact-probe-identities-and-incident-correlation-before-security-evidence-readback/);
 assert.match(workflow,/7,22,37,52 \* \* \* \*/);
 assert.match(workflow,/id-token: write/);
 assert.match(workflow,/refs\/heads\/main/);
 assert.match(workflow,/agent/);
 const client=readFileSync('netlify/functions/security-trust.mjs','utf8');
 assert.match(client,/projectCustomerSecurityTrustResponse/);
 assert.match(client,/resolveIdentityTenant/);
 assert.match(client,/return json\(admin\?response:projectCustomerSecurityTrustResponse\(response\)\)/);
 const sql=readFileSync('supabase/migrations/20261007155500_data_ai_security_trust_center_v1.sql','utf8');
 assert.match(sql,/tenant_id in\s*\(v_tenant\s*,\s*'canonical'\s*\)/i);
});
