/* Restricted server-only transport into canonical Security Trust Center.
 * This is NOT a customer-accessible write API. The only authorized caller
 * is the original security-operations-proof workflow on protected main,
 * authenticated with fresh signed GitHub Actions OIDC. The commercial
 * heartbeat background function imports refreshGuardianHeartbeat directly;
 * that path has no public input.
 */
import {verifyGitHubActionsOidc} from './_security-guardian-oidc.mjs';
import {createSecurityTrustClient} from './_security-trust-client.mjs';
import {assertExactGuardianEvidence,runSecurityGuardian} from '../../tools/security/site-guardian.mjs';
import managedSites from '../../config/security-managed-sites.json' with {type:'json'};

const respond=(body,status)=>Response.json(body,{status,headers:{
 'cache-control':'private, no-store','vary':'authorization','x-content-type-options':'nosniff'}});
export function validateSecurityGuardianReport(body,now=Date.now()){
 const d=body&&typeof body==='object'&&!Array.isArray(body)?body:null;
 const start=Date.parse(String(d?.checkedAt||'')),end=Date.parse(String(d?.expiresAt||''));
 if(d?.schemaVersion!==1||!Number.isFinite(start)||!Number.isFinite(end)||start>now+60000||
 now-start>300000||end-start!==2700000||end<=now)throw Error('INVALID_SECURITY_HEARTBEAT_TIME');
 if(!['VERIFIED','WARN','FAIL'].includes(d.status)||!Number.isInteger(d.total)||d.total!==22||
 ![d.verified,d.warning,d.failed].every(Number.isInteger)||d.verified<0||d.warning<0||d.failed<0||
 d.verified+d.warning+d.failed!==d.total||d.evidenceAvailable!==true||
 (d.status==='VERIFIED')!==(d.warning===0&&d.failed===0)||
 (d.status==='FAIL')!==(d.failed>0))throw Error('INVALID_SECURITY_HEARTBEAT_COUNTS');
 if(!Array.isArray(d.sites)||d.sites.length!==22||!Array.isArray(d.issues)||d.issues.length!==d.failed+d.warning)
  throw Error('INVALID_SECURITY_HEARTBEAT_EVIDENCE');
 const tallied={VERIFIED:0,WARN:0,FAIL:0};
 for(const item of d.sites)tallied[item.status]=(tallied[item.status]||0)+1;
 if(tallied.VERIFIED!==d.verified||tallied.WARN!==d.warning||tallied.FAIL!==d.failed)
  throw Error('SECURITY_STATUS_COUNT_MISMATCH');
 const counts=new Map();for(const item of d.sites)counts.set(item.id,(counts.get(item.id)||0)+1);
 if(counts.size!==18||counts.get('bedrijfsgeheugen')!==5||
  [...counts].some(([id,n])=>id!=='bedrijfsgeheugen'&&n!==1))
  throw Error('SECURITY_INVENTORY_COVERAGE_INCOMPLETE');
 if(d.issues.filter(x=>x.severity==='HIGH').length!==d.failed||
  d.issues.filter(x=>x.severity==='REVIEW').length!==d.warning||
  d.issues.some(x=>!(/^[a-f0-9]{16}$/.test(String(x.fingerprint||'')))))
  throw Error('SECURITY_ISSUE_EVIDENCE_MISMATCH');
 const ids=d.sites.map(s=>String(s?.id||''));
 if(!ids.includes('bedrijfsgeheugen')||!ids.includes('pw-zaalcoach')||!ids.includes('pw-veldcoach')||
 ids.some(id=>!(/^[a-z0-9-]{3,75}$/.test(id)))||
 d.sites.some(s=>!['VERIFIED','WARN','FAIL'].includes(s.status)||!(/^[A-Z0-9_]{3,60}$/.test(String(s.code||'')))))
 throw Error('INVALID_SECURITY_SITE_EVIDENCE');
 return assertExactGuardianEvidence(d);
}
/* Validates the daily vulnerability sweep and turns it into expiring, private
 * Security Trust observations. Status is decided here, never by the sender.
 */
export const SWEEP_KIND='platform-vulnerability-sweep';
const TTL=36*3600000;
const counts=(value,keys)=>{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('INVALID_SWEEP_COUNTS');
 return Object.fromEntries(keys.map(key=>{
  const n=value[key];
  if(!Number.isInteger(n)||n<0||n>1000000)throw Error('INVALID_SWEEP_COUNTS');
  return [key,n];
 }));
};
export function validatePlatformSweep(body,now=Date.now()){
 const start=Date.parse(String(body?.checkedAt||'')),end=Date.parse(String(body?.expiresAt||''));
 if(body?.schemaVersion!==1||body?.kind!==SWEEP_KIND||!Number.isFinite(start)||start>now+60000||now-start>900000||end-start!==TTL)
  throw Error('INVALID_SWEEP_TIME');
 const code=counts(body.codeScanning,['open','critical','high','medium','low','newHigh']);
 if(code.critical+code.high+code.medium+code.low!==code.open||code.newHigh>code.critical+code.high)throw Error('INVALID_SWEEP_COUNTS');
 const deps=counts(body.dependencies,['packages','critical','high','moderate','low']);
 if(deps.packages<1)throw Error('INVALID_SWEEP_COUNTS');
 return {checkedAt:body.checkedAt,expiresAt:body.expiresAt,code,deps};
}
export function sweepObservations({code,deps,checkedAt,expiresAt},runId){
 const common={source:'daily-vulnerability-sweep',expiresAt};
 return [
  // Critical or recent high findings fail; the known backlog stays amber until it is empty.
  {...common,providerKey:'GITHUB',controlKey:'CODEQL',status:code.critical||code.newHigh?'FAIL':code.open?'WARN':'PASS',evidence:{...code,checkedAt,runId}},
  {...common,providerKey:'WEBSITE',controlKey:'DEPENDENCY_AUDIT',status:deps.critical||deps.high?'FAIL':deps.moderate||deps.low?'WARN':'PASS',evidence:{...deps,checkedAt,runId}}
 ];
}
export async function storePlatformSweep(client,sweep,runId){
 const wanted=sweepObservations(sweep,runId);
 for(const observation of wanted)await client.observe('canonical',observation,'github-actions/security-operations-proof/'+runId);
 const rows=(await client.get('canonical'))?.snapshot?.managementObservations||[];
 for(const observation of wanted){
  const row=rows.find(o=>String(o.provider_key||o.providerKey)===observation.providerKey&&String(o.control_key||o.controlKey)===observation.controlKey);
  const expires=Date.parse(String(row?.expires_at||row?.expiresAt||''));
  if(!row||String(row.status||'').toUpperCase()!==observation.status||!(expires>=Date.parse(observation.expiresAt)-120000))
   throw Error('SWEEP_READBACK_FAILED');
 }
 return wanted.length;
}
const GITHUB_SOURCE='existing-security-operations-proof';
const HEARTBEAT_SOURCE='commercial-heartbeat-site-guardian';
const RENEW_BEFORE_MS=17*60000;
const currentHeartbeat=async client=>((await client.get('canonical'))?.snapshot?.managementObservations||[])
 .find(o=>String(o.control_key||o.controlKey)==='SECURITY_HEARTBEAT'&&String(o.provider_key||o.providerKey)==='WEBSITE');
const expiryOf=row=>Date.parse(String(row?.expires_at||row?.expiresAt||''));
export async function storeGuardianHeartbeat(client,report,{source,runId}){
 await client.observe('canonical',{
  providerKey:'WEBSITE',controlKey:'SECURITY_HEARTBEAT',status:report.status,source,expiresAt:report.expiresAt,
  evidence:{scope:'managed-netlify-projects',checkedAt:report.checkedAt,total:report.total,
   verified:report.verified,warning:report.warning,failed:report.failed,runId}
 },source===GITHUB_SOURCE?'github-actions/security-operations-proof/'+runId:source+'/'+runId);
 const current=await currentHeartbeat(client);
 if(!current||!(expiryOf(current)>=Date.parse(report.expiresAt)-120000)||
  String(current.status||'').toUpperCase()!==report.status)throw Error('INDEPENDENT_SECURITY_READBACK_FAILED');
}
/* GitHub started this probe 8 times in 48 hours while evidence is valid for 45
 * minutes. The existing five-minute commercial heartbeat renews it: the same
 * probe, validation, lifetime and readback. Any failure stores nothing, so
 * missing proof still expires. It never makes the commercial heartbeat fail.
 */
export async function refreshGuardianHeartbeat({client,probe=()=>runSecurityGuardian({config:managedSites}),clock=Date.now}={}){
 try{
  client??=createSecurityTrustClient();
  const now=clock();
  if(expiryOf(await currentHeartbeat(client))-now>RENEW_BEFORE_MS)return {state:'CURRENT'};
  const report=validateSecurityGuardianReport(await probe(),clock());
  await storeGuardianHeartbeat(client,report,{source:HEARTBEAT_SOURCE,runId:String(now)});
  return {state:'RENEWED',status:report.status,expiresAt:report.expiresAt};
 }catch{return {state:'NOT_RENEWED'};}
}
export default async request=>{
 if(request.method!=='POST')return respond({error:'METHOD_NOT_ALLOWED'},405);
 if(!/application\/json/i.test(request.headers.get('content-type')||''))return respond({error:'UNSUPPORTED_MEDIA_TYPE'},415);
 let subject;
 try{subject=await verifyGitHubActionsOidc(request.headers.get('authorization'));}catch{return respond({error:'UNAUTHORIZED'},401);}
 let report,sweep;
 try{
  const raw=await request.text();
  if(raw.length>30000)throw Error('PAYLOAD_TOO_LARGE');
  const body=JSON.parse(raw);
  if(body?.kind===SWEEP_KIND)sweep=validatePlatformSweep(body);
  else report=validateSecurityGuardianReport(body);
 }catch{return respond({error:'INVALID_REPORT'},400);}
 try{
  const client=createSecurityTrustClient();
  if(sweep){
   const controls=await storePlatformSweep(client,sweep,subject.runId);
   return respond({stored:true,readback:true,controls,checkedAt:sweep.checkedAt,expiresAt:sweep.expiresAt},200);
  }
  await storeGuardianHeartbeat(client,report,{source:GITHUB_SOURCE,runId:subject.runId});
  return respond({stored:true,readback:true,status:report.status,checkedAt:report.checkedAt,expiresAt:report.expiresAt},200);
 }catch{return respond({error:'SECURITY_HEARTBEAT_WRITE_OR_READBACK_FAILED'},502);}
};
export const config={path:'/api/security-guardian-ingest'};
