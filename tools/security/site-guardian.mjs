/** Existing Security Operations worker: read-only, bounded, authorized owned URLs only.
 * A green check covers this bounded HTTP probe, NOT absence of vulnerabilities.
 * Incidents are deduplicated and escalated by the existing workflow, never by
 * direct public vulnerability disclosure or unapproved deployment.
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {evaluateHeaders} from './verify-public-security-headers.mjs';

const HERE=dirname(fileURLToPath(import.meta.url));
const inventoryPath=resolve(HERE,'../../config/security-managed-sites.json');
export const sha=value=>createHash('sha256').update(value).digest('hex').slice(0,16);
// Fixed, reviewed inventory: a config-only change cannot silently replace a site
// with another Netlify-hosted destination or omit a monitored project.
export const AUTHORIZED_SITE_URLS=Object.freeze({
  "bedrijfsgeheugen": "https://www.bedrijfsgeheugen.nl/",
  "pw-zaalcoach": "https://pw-mo14-1.netlify.app/zaalplanner/",
  "pw-veldcoach": "https://pw-mo14-1.netlify.app/veldplanner/",
  "buurtfeeststokhorst": "https://buurtfeeststokhorst.netlify.app/",
  "governance-ai": "https://governance-ai.netlify.app/",
  "postvak-gezin": "https://postvak-gezin.netlify.app/",
  "bg-portaal-bronsync": "https://bg-portaal-bronsync.netlify.app/",
  "fascinating-kataifi-09fd89": "https://fascinating-kataifi-09fd89.netlify.app/",
  "earnest-vacherin-acf2ba": "https://earnest-vacherin-acf2ba.netlify.app/",
  "elegant-melomakarona-56ed6f": "https://elegant-melomakarona-56ed6f.netlify.app/",
  "funny-monstera-c53f35": "https://funny-monstera-c53f35.netlify.app/",
  "magnificent-bonbon-0b87fc": "https://magnificent-bonbon-0b87fc.netlify.app/",
  "lively-chebakia-fd7569": "https://lively-chebakia-fd7569.netlify.app/",
  "stupendous-cocada-04bc27": "https://stupendous-cocada-04bc27.netlify.app/",
  "dashing-faun-ad16d3": "https://dashing-faun-ad16d3.netlify.app/",
  "archive-bg-portaal-wijzigingen": "https://archive-bg-portaal-wijzigingen.netlify.app/",
  "archive-mo14-1-temp": "https://archive-mo14-1-temp.netlify.app/",
  "archive-bedrijfsgeheugen-klantportaal-test": "https://archive-bedrijfsgeheugen-klantportaal-test.netlify.app/"
});
const REVIEWED_SITE_COUNT=Object.keys(AUTHORIZED_SITE_URLS).length;
const AUTHORIZED_HOSTS=new Set(Object.values(AUTHORIZED_SITE_URLS).map(value=>new URL(value).hostname));
const allowedHost=h=>AUTHORIZED_HOSTS.has(h);
const readable=e=>String(e?.name||'PROBE_FAILED').replace(/[^A-Z0-9 _-]/gi,'').slice(0,45);
export function validateInventory(config){
 if(!config||config.version!==1||config.expected_projects!==17||!Array.isArray(config.sites)||config.sites.length!==REVIEWED_SITE_COUNT)
  throw Error('INCOMPLETE_SECURITY_INVENTORY');
 const ids=new Set(),urls=new Set();
 for(const s of config.sites){
  const u=new URL(s.url);
  if(!/^[a-z0-9-]{3,75}$/.test(s.id)||ids.has(s.id)||urls.has(s.url)||u.protocol!=='https:'||!allowedHost(u.hostname)||AUTHORIZED_SITE_URLS[s.id]!==s.url||u.username||u.password||u.search||u.hash)
   throw Error('INVALID_SITE_OR_DUPLICATE_INVENTORY');
  if(!['critical','coach','standard','protected','archive'].includes(s.mode))throw Error('INVALID_MONITORING_MODE');
  ids.add(s.id);urls.add(s.url);
 }
 if(!ids.has('bedrijfsgeheugen')||!ids.has('pw-zaalcoach')||!ids.has('pw-veldcoach'))throw Error('REQUIRED_PRODUCTION_SITE_MISSING');
 return config;
}
export function classifyResponse(site,response){
 const status=Number(response.status),h=response.headers;
 if(status>=300&&status<400)return {status:'WARN',code:'UNVERIFIED_REDIRECT'};
 if(site.mode==='protected'){
  if(status===401||status===403)return {status:'VERIFIED',code:'PROTECTED_GATE_OBSERVED'};
  if(status>=200&&status<400)return {status:'FAIL',code:'UNEXPECTED_PUBLIC_ACCESS'};
  return {status:'WARN',code:'PROTECTION_NOT_PROVEN'};
 }
 if(site.mode==='archive'){
  if(status===401||status===403||status===404||status===410)return {status:'VERIFIED',code:'ARCHIVE_RESTRICTED_OR_GONE'};
  if(status>=200&&status<400)return {status:'WARN',code:'ARCHIVE_EXPOSURE_REVIEW'};
  return {status:'WARN',code:'ARCHIVE_STATUS_UNCERTAIN'};
 }
 if(status<200||status>=400)return {status:site.mode==='critical'?'FAIL':'WARN',code:'WEBSITE_NOT_AVAILABLE'};
 const u=new URL(response.url||site.url);
 if(!allowedHost(u.hostname)||u.protocol!=='https:')return {status:'FAIL',code:'UNEXPECTED_REDIRECT'};
 const checked=evaluateHeaders(h,site.mode==='coach'?'coach':'business');
 if((site.mode==='critical'||site.mode==='coach')&&!checked.passed)return {status:'FAIL',code:'CRITICAL_HEADERS_INCOMPLETE',missing:checked.missing};
 if(site.mode==='standard'){
  if((h.get('x-content-type-options')||'').toLowerCase()!=='nosniff'||!(h.get('strict-transport-security')||'').includes('max-age='))
   return {status:'WARN',code:'STANDARD_SECURITY_HEADERS_INCOMPLETE'};
 }
 return {status:'VERIFIED',code:'BOUNDED_HTTP_CHECK_PASSED'};
}
async function head(site,fetcher){
 const url=site.url,options={method:'HEAD',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(9000),headers:{'user-agent':'BG-Security-Operations-ReadOnly/1.0'}};
 const first=await fetcher(url,options);
 if(first.status===405||first.status===501){await first.body?.cancel?.();return fetcher(url,{...options,method:'GET',headers:{...options.headers,range:'bytes=0-0'}});}
 return first;
}
export async function probeSite(site,fetcher=fetch){
 let last;
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await head(site,fetcher);
   try{
    // Only the provider-proven historical coach alias may traverse one exact
    // permanent redirect; never enable arbitrary redirect following.
    if(site.id==='pw-veldcoach'&&site.mode==='coach'&&site.url===AUTHORIZED_SITE_URLS['pw-veldcoach']&&[301,308].includes(response.status)){
     const location=response.headers.get('location');
     const target=AUTHORIZED_SITE_URLS['pw-zaalcoach'];
     if(location==='/zaalplanner/'||location===target){
      const next=await head({...site,url:target},fetcher);
      try{
       const verified=classifyResponse({...site,url:target},next);
       // A second hop, response URL mismatch or non-200 is not an accepted alias.
       if(next.status!==200||next.url!==target)return {id:site.id,mode:site.mode,status:'WARN',code:'UNVERIFIED_REDIRECT'};
       return {id:site.id,mode:site.mode,...verified,...(verified.status==='VERIFIED'?{code:'BOUNDED_HTTP_CHECK_PASSED'}:{})};
      }finally{await next.body?.cancel?.().catch(()=>{});}
     }
    }
    return {id:site.id,mode:site.mode,...classifyResponse(site,response)};
   }
   finally{await response.body?.cancel?.().catch(()=>{});}
  }catch(e){last=e;}
 }
 return {id:site.id,mode:site.mode,status:site.mode==='critical'?'FAIL':'WARN',code:'PROBE_UNAVAILABLE',reason:readable(last)};
}
const PRIVATE_SOURCE_PATHS=Object.freeze([
 '/supabase/migrations/20261014124402_scoped_external_reconcile_auth_retry_20261014.sql',
 '/scripts/security-operations-proof.mjs','/config/brain-delivery-system.json','/package.json'
]);
const siteProbeId=id=>sha('PROBE:SITE:'+id);
const privateProbeId=pathname=>sha('PROBE:PRIVATE_SOURCE:'+pathname);
export async function checkPrivateSourceExposure(fetcher=fetch){
 const issues=[];
 for(const pathname of PRIVATE_SOURCE_PATHS){
  try{
   const r=await fetcher('https://www.bedrijfsgeheugen.nl'+pathname,{method:'GET',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(9000)});
   try{
    if(r.status===404)issues.push({id:'bedrijfsgeheugen',mode:'critical',probeId:privateProbeId(pathname),status:'VERIFIED',code:'PRIVATE_SOURCE_HIDDEN',fingerprint:sha('PRIVATE_SOURCE:'+pathname)});
    else issues.push({id:'bedrijfsgeheugen',mode:'critical',probeId:privateProbeId(pathname),status:'FAIL',code:'PRIVATE_SOURCE_NOT_404',fingerprint:sha('PRIVATE_SOURCE:'+pathname),pathHash:sha(pathname),httpStatus:r.status});
   }finally{await r.body?.cancel?.().catch(()=>{});}
  }catch{issues.push({id:'bedrijfsgeheugen',mode:'critical',probeId:privateProbeId(pathname),status:'FAIL',code:'PRIVATE_SOURCE_PROBE_UNAVAILABLE',fingerprint:sha('PRIVATE_SOURCE_PROBE:'+pathname)});}
 }
 return issues;
}
// Exact coverage is a structural evidence requirement, not proof that the
// authenticated scanner is independently trustworthy or a site is invulnerable.
// A stable, domain-separated probe identity disambiguates the four private checks.
const siteCodes=Object.freeze({
 UNVERIFIED_REDIRECT:['WARN'],PROTECTED_GATE_OBSERVED:['VERIFIED'],
 UNEXPECTED_PUBLIC_ACCESS:['FAIL'],PROTECTION_NOT_PROVEN:['WARN'],
 ARCHIVE_RESTRICTED_OR_GONE:['VERIFIED'],ARCHIVE_EXPOSURE_REVIEW:['WARN'],
 ARCHIVE_STATUS_UNCERTAIN:['WARN'],WEBSITE_NOT_AVAILABLE:['WARN','FAIL'],
 UNEXPECTED_REDIRECT:['FAIL'],CRITICAL_HEADERS_INCOMPLETE:['FAIL'],
 STANDARD_SECURITY_HEADERS_INCOMPLETE:['WARN'],BOUNDED_HTTP_CHECK_PASSED:['VERIFIED'],
 PROBE_UNAVAILABLE:['WARN','FAIL']
});
const privateCodes=Object.freeze({PRIVATE_SOURCE_HIDDEN:['VERIFIED'],PRIVATE_SOURCE_NOT_404:['FAIL'],PRIVATE_SOURCE_PROBE_UNAVAILABLE:['FAIL']});
export function assertExactGuardianEvidence(report){
 if(report?.monitor!=='existing-security-operations-proof'||!Array.isArray(report.sites)||!Array.isArray(report.issues))throw Error('INVALID_SECURITY_PROBE_SCOPE');
 const expected=new Map(Object.keys(AUTHORIZED_SITE_URLS).map(id=>[siteProbeId(id),{id}]));
 for(const path of PRIVATE_SOURCE_PATHS)expected.set(privateProbeId(path),{id:'bedrijfsgeheugen',path});
 if(expected.size!==Object.keys(AUTHORIZED_SITE_URLS).length+PRIVATE_SOURCE_PATHS.length||report.sites.length!==expected.size)throw Error('INVALID_SECURITY_PROBE_SCOPE');
 const incidents=new Map();
 for(const row of report.sites){
  const spec=expected.get(row?.probeId);
  if(!spec||row.id!==spec.id)throw Error('INVALID_SECURITY_PROBE_SCOPE');
  expected.delete(row.probeId);
  const codes=spec.path?privateCodes:siteCodes;
  if(!Object.hasOwn(codes,row.code)||!codes[row.code].includes(row.status))throw Error('INVALID_SECURITY_PROBE_RESULT');
  if(row.status==='VERIFIED')continue;
  const fingerprint=spec.path?sha((row.code==='PRIVATE_SOURCE_PROBE_UNAVAILABLE'?'PRIVATE_SOURCE_PROBE:':'PRIVATE_SOURCE:')+spec.path):sha(row.id+':'+row.code);
  if(incidents.has(fingerprint))throw Error('INVALID_SECURITY_INCIDENT_SCOPE');
  incidents.set(fingerprint,{severity:row.status==='FAIL'?'HIGH':'REVIEW',code:row.code,siteHash:sha(row.id)});
 }
 if(expected.size||report.issues.length!==incidents.size)throw Error('INVALID_SECURITY_INCIDENT_SCOPE');
 for(const issue of report.issues){
  const original=incidents.get(issue?.fingerprint);
  if(!original||issue.severity!==original.severity||issue.code!==original.code||issue.siteHash!==original.siteHash)throw Error('INVALID_SECURITY_INCIDENT_SCOPE');
  incidents.delete(issue.fingerprint);
 }
 if(incidents.size)throw Error('INVALID_SECURITY_INCIDENT_SCOPE');
 return report;
}
export function summarizeReport(results,checkedAt=new Date().toISOString(),expiresMinutes=45){
 const invalidDate=Date.parse(checkedAt);if(!Number.isFinite(invalidDate))throw Error('INVALID_CHECK_TIME');
 const issues=results.filter(r=>r.status!=='VERIFIED');
 const critical=issues.filter(r=>r.status==='FAIL');
 const status=critical.length?'FAIL':issues.length?'WARN':'VERIFIED';
 const expiresAt=new Date(invalidDate+expiresMinutes*60000).toISOString();
 return {schemaVersion:1,checkedAt,expiresAt,monitor:'existing-security-operations-proof',status,
  total:results.length,verified:results.length-issues.length,warning:issues.length-critical.length,failed:critical.length,
  issues:issues.map(x=>({fingerprint:x.fingerprint||sha(x.id+':'+x.code),severity:x.status==='FAIL'?'HIGH':'REVIEW',code:x.code,siteHash:sha(x.id)})),
  sites:results.map(x=>({id:x.id,probeId:x.probeId||siteProbeId(x.id),status:x.status,code:x.code})),evidenceAvailable:true};
}
export async function runSecurityGuardian({fetcher=fetch,config,now=new Date()}={}){
 const cfg=validateInventory(config||JSON.parse(await readFile(inventoryPath,'utf8')));
 const results=[];
 const concurrency=4;let at=0;
 const workers=Array.from({length:concurrency},async()=>{
  while(at<cfg.sites.length){const site=cfg.sites[at++];results.push(await probeSite(site,fetcher));}
 });
 await Promise.all(workers);results.sort((a,b)=>a.id.localeCompare(b.id));
 results.push(...await checkPrivateSourceExposure(fetcher));
 return summarizeReport(results,now.toISOString(),cfg.expiry_minutes);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=await runSecurityGuardian();
 const output=process.argv.indexOf('--output');
 if(output!==-1&&process.argv[output+1])await writeFile(process.argv[output+1],JSON.stringify(report,null,2)+'\n',{mode:0o600});
 console.log(JSON.stringify({status:report.status,checkedAt:report.checkedAt,expiresAt:report.expiresAt,total:report.total,verified:report.verified,warning:report.warning,failed:report.failed,issueCodes:[...new Set(report.issues.map(x=>x.code))]}));
}
