import { resolveCompanyPublication } from './publication-campaign.mjs';
import { createClient } from 'npm:@supabase/supabase-js@2';

const TOKEN_HASH='0ca9abe4469bea5e83355a193662d5d9455b04f7b6f76a668755e87348eadb75';
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
async function sha256(value:string){const bytes=new TextEncoder().encode(value);const digest=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');}
function blogContentId(canonical:string,payload:any){const explicit=String(payload?.content_id||'').trim();if(explicit)return explicit;try{const path=new URL(String(canonical||'')).pathname;const match=path.match(/^\/blog\/([a-z0-9-]+)\/?$/);return match?`blog:${match[1]}`:'';}catch{return '';}}
function eventType(type:string){const t=String(type||'').trim();if(t==='page_view'||t==='organic_landing')return 'visit';if(t==='money_link_click'||t==='primary_cta_click'||t==='secondary_cta_click')return 'cta';if(t==='engaged_view')return 'engagement';if(t==='lead_outcome'||t==='frisse_blik_start'||t==='selfscan_start')return 'lead';return t;}

// A separate, source-only authority. The original service-token actions below
// retain their own authorization; this OIDC capability cannot invoke them.
const SEO_RECEIPT_ACTION='technical_seo_audit_receipt_v1';
const SEO_REPOSITORY='arthurprinsen-ai/Bedrijfsgeheugen';
const SEO_REPOSITORY_ID='1303700955';
const SEO_OWNER_ID='236997948';
const SEO_WORKFLOW=`${SEO_REPOSITORY}/.github/workflows/canonical-brand-shell-live-readback.yml@refs/heads/main`;
const SEO_ISSUER='https://token.actions.githubusercontent.com';
const SEO_AUDIENCE='bedrijfsgeheugen-canonical-technical-seo-audit-v1';
const SEO_SUBJECT=`repo:arthurprinsen-ai@${SEO_OWNER_ID}/Bedrijfsgeheugen@${SEO_REPOSITORY_ID}:ref:refs/heads/main`;
const SEO_ORIGIN='https://www.bedrijfsgeheugen.nl';
const SEO_REPORT_PATH='sitewide-seo-health-report.json';
const SEO_BODY_LIMIT=6*1024*1024,SEO_ZIP_LIMIT=4*1024*1024,SEO_REPORT_LIMIT=8*1024*1024;
const SEO_STEPS={
  runtime_identity:'Resolve runtime-applicable production commit',
  production_contract:'Wait for exact Netlify production commit and verify canonical shell + SEO order engine',
  browser_audit:'Verify every public production page is visibly rendered',
  visual_regression:'Production UI visual regression readback',
  report_context:'Capture original technical audit receipt context',
  report_upload:'Retain original production technical SEO report'
};
class SeoReceiptError extends Error{code:string;status:number;constructor(code:string,status=400){super(code);this.code=code;this.status=status;}}
function seoRequire(ok:unknown,code:string,status=400):asserts ok{if(!ok)throw new SeoReceiptError(code,status);}
function seoObject(value:any){return value!==null&&typeof value==='object'&&!Array.isArray(value);}
function seoId(value:any){return typeof value==='string'&&/^[1-9][0-9]{0,15}$/.test(value)&&Number.isSafeInteger(Number(value));}
function seoSha(value:any){return typeof value==='string'&&/^[0-9a-f]{40}$/.test(value);}
function seoTime(value:any){return typeof value==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(value)?Date.parse(value):NaN;}
function seoCanonical(value:any):string{
  if(Array.isArray(value))return '['+value.map(seoCanonical).join(',')+']';
  if(seoObject(value))return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+seoCanonical(value[key])).join(',')+'}';
  return JSON.stringify(value);
}
async function seoDigest(bytes:Uint8Array){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');}
function seoDecodeJson(bytes:Uint8Array,code:string){try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new SeoReceiptError(code);}}
async function seoReadBounded(response:Request|Response,limit:number,code:string,timeout=6500){
  const length=response.headers.get('content-length');
  seoRequire(length===null||(/^\d+$/.test(length)&&Number(length)<=limit),code,413);
  seoRequire(response.body,code);
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];
  let total=0,timer:ReturnType<typeof setTimeout>|undefined;
  const deadline=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{void reader.cancel().catch(()=>{});reject(new SeoReceiptError(code,408));},timeout);});
  try{
    while(true){
      const {done,value}=await Promise.race([reader.read(),deadline]);
      if(done)break;
      total+=value.byteLength;
      if(total>limit){void reader.cancel().catch(()=>{});throw new SeoReceiptError(code,413);}
      chunks.push(value);
    }
    const bytes=new Uint8Array(total);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    return bytes;
  }finally{clearTimeout(timer);reader.releaseLock();}
}
async function seoFetchJson(url:string,limit=65536){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
  try{
    const response=await fetch(url,{redirect:'error',signal:controller.signal,headers:{accept:'application/json','cache-control':'no-cache'}});
    seoRequire(response.status===200,'NATIVE_READ_UNAVAILABLE',502);
    const bytes=await seoReadBounded(response,limit,'NATIVE_RESPONSE_LIMIT');
    return seoDecodeJson(bytes,'NATIVE_RESPONSE_INVALID');
  }catch(error){if(error instanceof SeoReceiptError)throw error;throw new SeoReceiptError('NATIVE_READ_UNAVAILABLE',502);}
  finally{clearTimeout(timer);}
}
async function seoServiceFetch(input:RequestInfo|URL,init?:RequestInit){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
  try{
    const response=await fetch(input,{...init,redirect:'error',signal:controller.signal});
    const bytes=await seoReadBounded(response,128*1024,'SOURCE_RESPONSE_LIMIT');
    return new Response(bytes,{status:response.status,headers:response.headers});
  }finally{clearTimeout(timer);}
}
function seoBase64(value:string,url=false){
  seoRequire(typeof value==='string'&&value.length>0&&(url?/^[A-Za-z0-9_-]+$/.test(value):/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)),'ENCODING_INVALID');
  try{const raw=atob(url?value.replace(/-/g,'+').replace(/_/g,'/'):value);return Uint8Array.from(raw,c=>c.charCodeAt(0));}
  catch{throw new SeoReceiptError('ENCODING_INVALID');}
}
async function seoVerifyOidc(req:Request){
  const authorization=req.headers.get('authorization')||'';
  seoRequire(/^Bearer [A-Za-z0-9_.-]+$/.test(authorization)&&authorization.length>=200&&authorization.length<=12000,'OIDC_REQUIRED',401);
  const token=authorization.slice(7),parts=token.split('.');
  seoRequire(parts.length===3,'OIDC_INVALID',401);
  const header=seoDecodeJson(seoBase64(parts[0],true),'OIDC_INVALID'),claims=seoDecodeJson(seoBase64(parts[1],true),'OIDC_INVALID');
  seoRequire(seoObject(header)&&header.alg==='RS256'&&(!header.typ||header.typ==='JWT')&&!header.crit&&typeof header.kid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(header.kid),'OIDC_HEADER_INVALID',401);
  const now=Math.floor(Date.now()/1000);
  seoRequire(seoObject(claims)&&claims.iss===SEO_ISSUER&&claims.aud===SEO_AUDIENCE&&claims.sub===SEO_SUBJECT
    &&claims.repository===SEO_REPOSITORY&&claims.repository_id===SEO_REPOSITORY_ID&&claims.repository_owner_id===SEO_OWNER_ID
    &&claims.workflow_ref===SEO_WORKFLOW&&claims.ref==='refs/heads/main'&&['push','workflow_dispatch'].includes(claims.event_name)
    &&seoSha(claims.sha)&&claims.workflow_sha===claims.sha&&seoId(claims.run_id)&&seoId(claims.run_attempt)
    &&Number(claims.run_attempt)<=100000,'OIDC_SCOPE_INVALID',403);
  seoRequire(Number.isSafeInteger(claims.iat)&&claims.iat<=now+60&&claims.iat>=now-600
    &&Number.isSafeInteger(claims.exp)&&claims.exp>now&&claims.exp<=now+600&&claims.exp>claims.iat
    &&(claims.nbf===undefined||(Number.isSafeInteger(claims.nbf)&&claims.nbf<=now+60)),'OIDC_TIME_INVALID',401);
  const jwks=await seoFetchJson(`${SEO_ISSUER}/.well-known/jwks`);
  seoRequire(Array.isArray(jwks?.keys)&&jwks.keys.length<=20,'OIDC_KEYS_INVALID',401);
  const keys=jwks.keys.filter((key:any)=>key?.kid===header.kid&&key.kty==='RSA'&&key.use==='sig'&&(!key.alg||key.alg==='RS256'));
  seoRequire(keys.length===1,'OIDC_KEY_UNAVAILABLE',401);
  try{
    const key=await crypto.subtle.importKey('jwk',keys[0],{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    const valid=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,seoBase64(parts[2],true),new TextEncoder().encode(parts[0]+'.'+parts[1]));
    seoRequire(valid,'OIDC_SIGNATURE_INVALID',401);
  }catch(error){if(error instanceof SeoReceiptError)throw error;throw new SeoReceiptError('OIDC_SIGNATURE_INVALID',401);}
  return claims;
}
function seoCrc32(bytes:Uint8Array){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
async function seoReportFromZip(zip:Uint8Array){
  seoRequire(zip.length>=98&&zip.length<=SEO_ZIP_LIMIT,'ZIP_SIZE_INVALID');
  const view=new DataView(zip.buffer,zip.byteOffset,zip.byteLength),u16=(at:number)=>view.getUint16(at,true),u32=(at:number)=>view.getUint32(at,true);
  const end=zip.length-22;
  seoRequire(u32(end)===0x06054b50&&u16(end+4)===0&&u16(end+6)===0&&u16(end+8)===1&&u16(end+10)===1&&u16(end+20)===0,'ZIP_DIRECTORY_INVALID');
  const central=u32(end+16),centralSize=u32(end+12);
  seoRequire(central>=30&&central+46<=end&&central+centralSize===end&&u32(central)===0x02014b50,'ZIP_DIRECTORY_INVALID');
  const flags=u16(central+8),method=u16(central+10),crc=u32(central+16),compressed=u32(central+20),size=u32(central+24);
  const nameLength=u16(central+28),extraLength=u16(central+30),commentLength=u16(central+32);
  seoRequire(u16(central+6)<=20&&(flags&~0x0808)===0&&(method===0||method===8)&&u16(central+34)===0&&u32(central+42)===0
    &&central+46+nameLength+extraLength+commentLength===end&&size>0&&size<=SEO_REPORT_LIMIT&&compressed>0&&compressed<=SEO_ZIP_LIMIT,'ZIP_ENTRY_INVALID');
  const nameBytes=new TextEncoder().encode(SEO_REPORT_PATH);
  const exactName=(start:number,length:number)=>length===nameBytes.length&&nameBytes.every((value,index)=>zip[start+index]===value);
  seoRequire(exactName(central+46,nameLength)&&u32(0)===0x04034b50&&u16(4)<=20&&u16(6)===flags&&u16(8)===method,'ZIP_PATH_INVALID');
  const localName=u16(26),localExtra=u16(28),dataStart=30+localName+localExtra,dataEnd=dataStart+compressed;
  seoRequire(exactName(30,localName)&&dataStart<=central&&dataEnd<=central,'ZIP_LOCAL_ENTRY_INVALID');
  const checkExtra=(start:number,length:number)=>{
    const stop=start+length;seoRequire(stop<=central||start>=central,'ZIP_EXTRA_INVALID');
    for(let offset=start;offset<stop;){seoRequire(offset+4<=stop,'ZIP_EXTRA_INVALID');const id=u16(offset),width=u16(offset+2);seoRequire(id!==1&&offset+4+width<=stop,'ZIP_EXTRA_INVALID');offset+=4+width;}
  };
  checkExtra(30+localName,localExtra);checkExtra(central+46+nameLength,extraLength);
  if(flags&8){
    const descriptorSize=central-dataEnd,offset=descriptorSize===16?4:0;
    seoRequire((descriptorSize===12||descriptorSize===16)&&(offset===0||u32(dataEnd)===0x08074b50)
      &&u32(dataEnd+offset)===crc&&u32(dataEnd+offset+4)===compressed&&u32(dataEnd+offset+8)===size,'ZIP_DESCRIPTOR_INVALID');
    seoRequire((u32(14)===0||u32(14)===crc)&&(u32(18)===0||u32(18)===compressed)&&(u32(22)===0||u32(22)===size),'ZIP_LOCAL_ENTRY_INVALID');
  }else seoRequire(dataEnd===central&&u32(14)===crc&&u32(18)===compressed&&u32(22)===size,'ZIP_LOCAL_ENTRY_INVALID');
  let bytes:Uint8Array;
  try{
    const payload=zip.slice(dataStart,dataEnd);
    bytes=method===0?payload:await seoReadBounded(new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate-raw'))),SEO_REPORT_LIMIT,'REPORT_SIZE_LIMIT');
  }catch(error){if(error instanceof SeoReceiptError)throw error;throw new SeoReceiptError('ZIP_DECOMPRESSION_FAILED');}
  seoRequire(bytes.length===size&&seoCrc32(bytes)===crc,'ZIP_CONTENT_INVALID');
  return {bytes,report:seoDecodeJson(bytes,'REPORT_JSON_INVALID')};
}
function seoRelease(value:any){
  if(!seoObject(value)||!seoSha(value.commit_ref)||typeof value.deploy_id!=='string'||value.deploy_id.length<1||value.deploy_id.length>128
    ||value.context!=='production'||value.contract!=='BRAIN-DELIVERY-v2'||value.production_authority!=='BG169')return null;
  return {commit_ref:value.commit_ref,deploy_id:value.deploy_id,context:value.context,contract:value.contract,production_authority:value.production_authority};
}
function seoReportSummary(report:any,claims:any,job:any){
  seoRequire(seoObject(report)&&report.version==='sitewide-seo-health-v2-20261124'
    &&report.source===SEO_ORIGIN&&report.production_identity?.scope==='CANONICAL_PRODUCTION','REPORT_SOURCE_INVALID');
  const checked=seoTime(report.checked_at_utc);
  seoRequire(Number.isFinite(checked)&&checked>=seoTime(job.started_at)&&checked<=seoTime(job.completed_at),'REPORT_TIME_INVALID');
  const context=report.audit_receipt_context;
  seoRequire(seoObject(context)&&context.contract==='original-technical-seo-audit-context-v1'&&context.repository===SEO_REPOSITORY
    &&context.repository_id===SEO_REPOSITORY_ID&&context.run_id===claims.run_id&&context.run_attempt===Number(claims.run_attempt)
    &&context.workflow_sha===claims.sha&&['exact-head','control-plane-ancestor'].includes(context.runtime_mode),'REPORT_CONTEXT_INVALID');
  const count=(value:any)=>Number.isSafeInteger(value)&&value>=0&&value<=10000000?value:null;
  const length=(value:any)=>Array.isArray(value)?count(value.length):null;
  // The original on-page scanner caps these two examples at 80. A full cap
  // proves a failure but does not prove the total number of missing URLs.
  const pageExamples=(value:any)=>Array.isArray(value)&&value.length<80?value.length:null;
  const text=(value:any)=>typeof value==='string'&&value.length<=128?value:null;
  const boolean=(value:any)=>typeof value==='boolean'?value:null;
  const page=report.pages,browser=report.browser_audit,identity=report.production_identity;
  const summary={
    version:report.version,checked_at_utc:report.checked_at_utc,source:report.source,
    source_sha:text(report.source_sha),release_sha:text(report.release_sha),status:text(report.status),on_page_status:text(report.on_page_status),coverage_complete:boolean(report.coverage_complete),
    pages:{expected:count(page?.expected),scanned:count(page?.scanned),error_free:count(page?.error_free),with_errors:count(page?.with_errors),missing_count:pageExamples(page?.missing),unexpected_count:pageExamples(page?.unexpected),duplicate_sitemap:count(page?.duplicates?.sitemap),duplicate_observations:count(page?.duplicates?.observations)},
    issue_counts:{ERROR:count(report.issue_counts?.ERROR),WARNING:count(report.issue_counts?.WARNING),NOTICE:count(report.issue_counts?.NOTICE)},
    browser:{status:text(browser?.status),expected_checks:count(browser?.expected_checks),observed_checks:count(browser?.observed_checks),coverage_complete:boolean(browser?.coverage_complete),missing_count:length(browser?.missing),unexpected_count:length(browser?.unexpected),duplicate_observations:count(browser?.duplicate_observations),failure_count:length(browser?.failures)},
    production_identity:{scope:identity.scope,status:text(identity.status),expected_sha:text(identity.expected_sha),observed_shas:Array.isArray(identity.observed_shas)&&identity.observed_shas.length<=1000&&identity.observed_shas.every(seoSha)?identity.observed_shas:null,missing_marker_count:length(identity.missing_or_invalid_markers)}
  };
  return {summary,context};
}
async function seoTechnicalAuditReceipt(req:Request){
  try{
    const selector=new URL(req.url).searchParams;
    seoRequire(selector.getAll('action').length===1&&selector.get('action')===SEO_RECEIPT_ACTION,'AUDIT_ACTION_INVALID',403);
    const claims=await seoVerifyOidc(req);
    seoRequire((req.headers.get('content-type')||'').split(';')[0].trim()==='application/json','CONTENT_TYPE_INVALID');
    const body=seoDecodeJson(await seoReadBounded(req,SEO_BODY_LIMIT,'BODY_SIZE_LIMIT'),'BODY_JSON_INVALID');
    seoRequire(seoObject(body)&&Object.keys(body).sort().join(',')==='action,archive_base64,artifact_id,audit_job_id,run_attempt,run_id'
      &&body.action===SEO_RECEIPT_ACTION&&body.run_id===claims.run_id&&body.run_attempt===Number(claims.run_attempt)&&seoId(body.audit_job_id),'AUDIT_REQUEST_SCOPE_INVALID',403);
    const hasArtifact=seoId(body.artifact_id);
    seoRequire(hasArtifact?(typeof body.archive_base64==='string'&&body.archive_base64.length<=Math.ceil(SEO_ZIP_LIMIT/3)*4):(body.artifact_id===null&&body.archive_base64===null),'ARTIFACT_INPUT_INVALID');
    const api=`https://api.github.com/repos/${SEO_REPOSITORY}/actions`;
    const nativeJob=await seoFetchJson(`${api}/jobs/${body.audit_job_id}`);
    const started=seoTime(nativeJob?.started_at),completed=seoTime(nativeJob?.completed_at),now=Date.now();
    const conclusions=['success','failure','cancelled','timed_out','action_required','neutral','skipped','stale','startup_failure'];
    seoRequire(seoObject(nativeJob)&&String(nativeJob.id)===body.audit_job_id&&String(nativeJob.run_id)===claims.run_id
      &&nativeJob.run_attempt===body.run_attempt&&nativeJob.head_sha===claims.sha&&nativeJob.head_branch==='main'&&nativeJob.name==='production-readback'
      &&nativeJob.status==='completed'&&conclusions.includes(nativeJob.conclusion)&&Number.isFinite(started)&&Number.isFinite(completed)
      &&completed>=started&&completed-started<=30*60*1000&&completed<=now+60000&&completed>=now-30*60*1000
      &&Array.isArray(nativeJob.steps)&&nativeJob.steps.length<=100,'NATIVE_AUDIT_JOB_INVALID',403);
    const requiredSteps:Record<string,string|null>={};
    for(const [key,name]of Object.entries(SEO_STEPS)){
      const matching=nativeJob.steps.filter((step:any)=>step?.name===name);
      seoRequire(matching.length<=1,'NATIVE_AUDIT_STEP_AMBIGUOUS',403);
      const step=matching[0];
      seoRequire(!step||(step.status==='completed'&&conclusions.includes(step.conclusion)),'NATIVE_AUDIT_STEP_INVALID',403);
      requiredSteps[key]=step?step.conclusion:null;
    }
    const auditJob={id:body.audit_job_id,name:nativeJob.name,run_id:claims.run_id,run_attempt:body.run_attempt,head_sha:nativeJob.head_sha,status:nativeJob.status,conclusion:nativeJob.conclusion,started_at:nativeJob.started_at,completed_at:nativeJob.completed_at,required_steps:requiredSteps};
    const artifactName=`sitewide-seo-health-production-${claims.sha}-${claims.run_id}-${body.run_attempt}`;
    let artifact:any,report:any=null,production:any={before:null,after:null,current:null,stable:false};
    const reasons:string[]=[];
    if(!hasArtifact){
      const list=await seoFetchJson(`${api}/runs/${claims.run_id}/artifacts?per_page=100&page=1`,256*1024);
      seoRequire(Number.isSafeInteger(list?.total_count)&&list.total_count>=0&&list.total_count<=100&&Array.isArray(list.artifacts)&&list.artifacts.length===list.total_count,'ARTIFACT_ABSENCE_UNPROVEN',403);
      seoRequire(list.artifacts.every((entry:any)=>seoObject(entry)&&typeof entry.name==='string'&&Number.isSafeInteger(entry.id)&&entry.id>0),'ARTIFACT_ABSENCE_UNPROVEN',403);
      seoRequire(!list.artifacts.some((entry:any)=>entry.name===artifactName),'EXPECTED_ARTIFACT_EXISTS',403);
      artifact={present:false,name:artifactName,absence_verified:true,absence_source:'GITHUB_NATIVE_RUN_ARTIFACT_LIST',list_complete:true,list_total_count:list.total_count};
      reasons.push('MISSING_REPORT');
    }else{
      const nativeArtifact=await seoFetchJson(`${api}/artifacts/${body.artifact_id}`);
      const created=seoTime(nativeArtifact?.created_at),run=nativeArtifact?.workflow_run;
      seoRequire(seoObject(nativeArtifact)&&String(nativeArtifact.id)===body.artifact_id&&nativeArtifact.name===artifactName&&nativeArtifact.expired===false
        &&Number.isSafeInteger(nativeArtifact.size_in_bytes)&&nativeArtifact.size_in_bytes>0&&nativeArtifact.size_in_bytes<=SEO_ZIP_LIMIT
        &&typeof nativeArtifact.digest==='string'&&/^sha256:[0-9a-f]{64}$/.test(nativeArtifact.digest)
        &&Number.isFinite(created)&&created>=started&&created<=completed&&seoObject(run)&&String(run.id)===claims.run_id
        &&String(run.repository_id)===SEO_REPOSITORY_ID&&String(run.head_repository_id)===SEO_REPOSITORY_ID&&run.head_sha===claims.sha&&run.head_branch==='main','NATIVE_ARTIFACT_INVALID',403);
      const zip=seoBase64(body.archive_base64),zipDigest=await seoDigest(zip);
      seoRequire(zip.length===nativeArtifact.size_in_bytes&&`sha256:${zipDigest}`===nativeArtifact.digest,'ARTIFACT_DIGEST_MISMATCH',403);
      const decoded=await seoReportFromZip(zip),normalized=seoReportSummary(decoded.report,claims,nativeJob);
      report=normalized.summary;
      artifact={present:true,id:body.artifact_id,name:artifactName,zip_sha256:zipDigest,native_digest:nativeArtifact.digest,size_in_bytes:zip.length,report_path:SEO_REPORT_PATH,report_sha256:await seoDigest(decoded.bytes),report_bytes:decoded.bytes.length,created_at:nativeArtifact.created_at};
      const before=seoRelease(normalized.context.before),after=seoRelease(normalized.context.after);
      let current=null;try{current=seoRelease(await seoFetchJson(`${SEO_ORIGIN}/release.json`));}catch{}
      const stable=!!before&&!!after&&!!current&&seoCanonical(before)===seoCanonical(after)&&seoCanonical(after)===seoCanonical(current)
        &&before.commit_ref===report.release_sha&&before.commit_ref===normalized.context.expected_production_sha;
      production={before,after,current,stable};
      if(nativeJob.conclusion!=='success'||Object.values(requiredSteps).some(value=>value!=='success'))reasons.push('AUDIT_JOB_NOT_SUCCESSFUL');
      if(report.source_sha!==claims.sha)reasons.push('CHECKER_SOURCE_UNPROVEN');
      const p=report.pages,b=report.browser,i=report.production_identity;
      if(report.coverage_complete!==true||p.expected===null||p.expected<1||p.scanned!==p.expected||p.error_free!==p.expected||p.with_errors!==0
        ||p.missing_count!==0||p.unexpected_count!==0||p.duplicate_sitemap!==0||p.duplicate_observations!==0)reasons.push('PAGE_AUDIT_INCOMPLETE_OR_FAILED');
      if(report.status!=='NO_ERRORS_IN_IMPLEMENTED_RULES'||report.on_page_status!=='NO_ERRORS_IN_IMPLEMENTED_RULES'||report.issue_counts.ERROR!==0
        ||report.issue_counts.WARNING===null||report.issue_counts.NOTICE===null)reasons.push('TECHNICAL_AUDIT_NOT_PASSING');
      if(b.status!=='PASSED'||b.coverage_complete!==true||b.expected_checks!==p.expected*3||b.observed_checks!==b.expected_checks
        ||b.missing_count!==0||b.unexpected_count!==0||b.duplicate_observations!==0||b.failure_count!==0)reasons.push('BROWSER_AUDIT_INCOMPLETE_OR_FAILED');
      if(i.status!=='MATCHED'||!seoSha(report.release_sha)||i.expected_sha!==report.release_sha||!Array.isArray(i.observed_shas)
        ||i.observed_shas.length!==1||i.observed_shas[0]!==report.release_sha||i.missing_marker_count!==0)reasons.push('PRODUCTION_IDENTITY_UNPROVEN');
      if(!stable)reasons.push('PRODUCTION_RELEASE_NOT_STABLE');
    }
    const passed=reasons.length===0,quality=passed?'INDEPENDENT_TECHNICAL_AUDIT_PROVEN':'MISSING_PASSING_TECHNICAL_AUDIT_PROOF';
    const evidence={contract:'original-technical-seo-audit-receipt-v1',tenant_id:'bedrijfsgeheugen',source_key:'technical_seo_audit',owner_component:'existing Powerhouse SEO Order Engine / BG169',writer_contract:'canonical-brand-shell-live-readback-v1',source_observed_at:nativeJob.completed_at,
      provenance:{authority:'growth-datahub-ingest:technical_seo_audit_receipt_v1',oidc_verified:true,native_artifact_verified:hasArtifact,native_artifact_absence_verified:!hasArtifact,native_job_verified:true,
        oidc_issuer:claims.iss,oidc_audience:claims.aud,oidc_subject:claims.sub,repository:claims.repository,repository_id:claims.repository_id,repository_owner_id:claims.repository_owner_id,
        workflow_ref:claims.workflow_ref,ref:claims.ref,event_name:claims.event_name,run_id:claims.run_id,run_attempt:body.run_attempt,sha:claims.sha,workflow_sha:claims.workflow_sha},
      artifact,audit_job:auditJob,report,production,acceptance:{passed,quality,reason_codes:reasons.sort()}};
    const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    seoRequire(url&&key,'SERVER_CONFIG',500);
    const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:seoServiceFetch}});
    const dedupe=`technical-seo-audit:${SEO_REPOSITORY_ID}:${claims.run_id}:${body.run_attempt}`,external=`github-actions:${SEO_REPOSITORY_ID}:${claims.run_id}:${body.run_attempt}`;
    const saved=await client.rpc('powerhouse_record_evidence_source_observation_v1',{p_source_key:'technical_seo_audit',p_dedupe_key:dedupe,p_external_event_id:external,p_observed_at:nativeJob.completed_at,p_evidence:evidence});
    seoRequire(!saved.error&&typeof saved.data==='string'&&/^[0-9a-f-]{36}$/.test(saved.data),'SOURCE_RECEIPT_STORE_FAILED',502);
    const readback=await client.from('powerhouse_evidence_source_observations').select('observation_id,source_key,dedupe_key,external_event_id,observed_at,evidence').eq('observation_id',saved.data).maybeSingle();
    const row=readback.data;
    seoRequire(!readback.error&&row?.observation_id===saved.data&&row.source_key==='technical_seo_audit'&&row.dedupe_key===dedupe&&row.external_event_id===external
      &&Date.parse(row.observed_at)===completed&&seoCanonical(row.evidence)===seoCanonical(evidence),'SOURCE_RECEIPT_READBACK_FAILED',502);
    return json({accepted:true,durable_source_receipt:true,source_key:'technical_seo_audit',dedupe_key:dedupe,observed_at:nativeJob.completed_at,quality,passed,report_sha256:artifact.report_sha256??null,reason_codes:evidence.acceptance.reason_codes});
  }catch(error){return json({accepted:false,error:error instanceof SeoReceiptError?error.code:'AUDIT_RECEIPT_FAILED'},error instanceof SeoReceiptError?error.status:500);}
}

Deno.serve(async(req:Request)=>{
  if(req.method!=='POST')return json({error:'METHOD_NOT_ALLOWED'},405);
  if(new URL(req.url).searchParams.getAll('action').includes(SEO_RECEIPT_ACTION))return seoTechnicalAuditReceipt(req);
  const token=req.headers.get('x-bg-service-token')||'';
  if(await sha256(token)!==TOKEN_HASH)return json({error:'UNAUTHORIZED'},401);
  let body:any;try{body=await req.json()}catch{return json({error:'INVALID_JSON'},400)}
  const action=String(body?.action||'');
  const url=Deno.env.get('SUPABASE_URL');const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key)return json({error:'SERVER_CONFIG'},500);
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  if(action==='event'){
    const publication=await resolveCompanyPublication(client,body.event);
    // A transient authority lookup failure keeps the existing durable queue retryable.
    if(!publication.ok)return json({error:'PUBLICATION_AUTHORITY_LOOKUP_FAILED'},503);
    const {data,error}=await client.rpc('bg_growth_ingest_event',{p_event:publication.event});
    if(error){console.error('EVENT_STORE_FAILED',error.message);return json({error:'EVENT_STORE_FAILED'},500);}
    return json({datahub:'supabase:growth_events',result:data},200);
  }
  if(action==='outcome'){
    const {data,error}=await client.rpc('bg_growth_ingest_outcome',{p_outcome:body.outcome});
    if(error){console.error('OUTCOME_STORE_FAILED',error.message);return json({error:'OUTCOME_STORE_FAILED'},500);}
    return json({datahub:'supabase:growth_outcomes',result:data},200);
  }
  if(action==='brain_delivery'){
    const queueId=String(body?.queue_id||'').trim();
    const state=String(body?.state||'').trim().toUpperCase();
    if(!queueId||!['DELIVERED','BLOCKED','QUEUED'].includes(state))return json({error:'INVALID_BRAIN_DELIVERY'},400);
    const patch:any={state,updated_at:new Date().toISOString()};
    if(state==='DELIVERED')patch.delivered_at=new Date().toISOString();
    if(body?.attempted)patch.last_attempt_at=new Date().toISOString();
    if(body?.attempted)patch.attempts=Number(body?.attempts||1);
    if(body?.last_error)patch.last_error=String(body.last_error).slice(0,500);
    const {data,error}=await client.from('growth_brain_queue').update(patch).eq('queue_id',queueId).select('queue_id,state,attempts,delivered_at,last_error').maybeSingle();
    if(error){console.error('BRAIN_QUEUE_UPDATE_FAILED',error.message);return json({error:'BRAIN_QUEUE_UPDATE_FAILED'},500);}
    return json({datahub:'supabase:growth_brain_queue',result:data},200);
  }
  if(action==='control_plane_terminal'){
    const terminal=body?.terminal||{};
    const required=(value:any,name:string)=>{const v=String(value??'').trim();if(!v)throw new Error(`${name}_MISSING`);return v};
    try{
      const obligationKey=required(terminal.obligation_id,'OBLIGATION_ID');
      const candidateSha=required(terminal.candidate_head_sha,'CANDIDATE_HEAD_SHA').toLowerCase();
      const mainSha=required(terminal.main_sha,'MAIN_SHA').toLowerCase();
      if(!/^[0-9a-f]{40}$/.test(candidateSha)||!/^[0-9a-f]{40}$/.test(mainSha))throw new Error('SHA_INVALID');
      const productionReadbackMode=String(terminal.production_readback_mode||'canonical_run');
      if(!['canonical_run','descendant_live','github_main'].includes(productionReadbackMode))throw new Error('PRODUCTION_READBACK_MODE_INVALID');
      const productionRunId=terminal.production_readback_run_id==null?null:Number(terminal.production_readback_run_id);
      const productionObservedSha=String(terminal.production_observed_sha||mainSha).toLowerCase();
      const productionDeployId=String(terminal.production_deploy_id||'').trim()||null;
      if(productionReadbackMode==='canonical_run'&&(!Number.isInteger(productionRunId)||(productionRunId as number)<1))throw new Error('PRODUCTION_READBACK_RUN_INVALID');
      if(productionReadbackMode==='descendant_live'){
        if(!/^[0-9a-f]{40}$/.test(productionObservedSha))throw new Error('PRODUCTION_OBSERVED_SHA_INVALID');
        if(!productionDeployId)throw new Error('PRODUCTION_DEPLOY_ID_MISSING');
        if(terminal.production_readback_verified!==true)throw new Error('PRODUCTION_DESCENDANT_READBACK_NOT_VERIFIED');
      }
      if(productionReadbackMode==='github_main'){
        if(!/^[0-9a-f]{40}$/.test(productionObservedSha))throw new Error('PRODUCTION_OBSERVED_SHA_INVALID');
        if(productionObservedSha!==mainSha)throw new Error('GITHUB_MAIN_READBACK_SHA_MISMATCH');
        if(productionRunId!==null)throw new Error('GITHUB_MAIN_READBACK_RUN_MUST_BE_NULL');
        if(productionDeployId!==null)throw new Error('GITHUB_MAIN_DEPLOY_ID_MUST_BE_NULL');
        if(terminal.production_readback_verified!==true)throw new Error('GITHUB_MAIN_READBACK_NOT_VERIFIED');
      }
      const projectionRequired=terminal.skill_projection_required===true;
      const projectionRunId=terminal.skill_projection_run_id==null?null:Number(terminal.skill_projection_run_id);
      if(projectionRequired&&(!Number.isInteger(projectionRunId)||(projectionRunId as number)<1))throw new Error('SKILL_PROJECTION_RUN_INVALID');
      if(terminal.outcome_verified!==true)throw new Error('OUTCOME_NOT_VERIFIED');
      const learningStatus=required(terminal.learning_status,'LEARNING_STATUS');
      if(!['APPLIED','NOT_APPLICABLE'].includes(learningStatus))throw new Error('LEARNING_STATUS_INVALID');
      if(projectionRequired&&learningStatus!=='APPLIED')throw new Error('LEARNING_PROJECTION_MISMATCH');
      const policyVersion=required(terminal.policy_version,'POLICY_VERSION');
      const skillVersion=required(terminal.skill_version,'SKILL_VERSION');
      const actor=required(terminal.actor||'github-actions','ACTOR');
      const migrationReadbackRequired=terminal.migration_readback_required===true;
      const expectedMigrations=Array.isArray(terminal.expected_migrations)?terminal.expected_migrations:[];
      const providerReadbackRequired=terminal.provider_readback_required===true;
      const providerReadbacks=Array.isArray(terminal.provider_readbacks)?terminal.provider_readbacks:[];
      if(providerReadbackRequired&&providerReadbacks.length===0)throw new Error('PROVIDER_READBACK_EXPECTATIONS_MISSING');
      const seenProviderFunctions=new Set<string>();
      for(const item of providerReadbacks){
        const fn=String(item?.function||'').trim();
        const version=Number(item?.version);
        const runtimeSha=String(item?.runtime_sha256||'').trim().toLowerCase();
        const state=String(item?.state||'ACTIVE').trim().toUpperCase();
        if(!/^[a-z0-9][a-z0-9_-]*$/.test(fn))throw new Error('PROVIDER_FUNCTION_IDENTITY_INVALID');
        if(seenProviderFunctions.has(fn))throw new Error('PROVIDER_FUNCTION_DUPLICATE');
        seenProviderFunctions.add(fn);
        if(!Number.isInteger(version)||version<1)throw new Error('PROVIDER_VERSION_INVALID');
        if(!/^[0-9a-f]{64}$/.test(runtimeSha))throw new Error('PROVIDER_RUNTIME_SHA256_INVALID');
        if(state!=='ACTIVE')throw new Error('PROVIDER_RUNTIME_NOT_ACTIVE');
      }
      if(migrationReadbackRequired&&expectedMigrations.length===0)throw new Error('MIGRATION_READBACK_EXPECTATIONS_MISSING');
      for(const migration of expectedMigrations){
        if(!/^\d{14}$/.test(String(migration?.version||''))||!/^[a-z0-9_]+$/.test(String(migration?.name||''))){
          throw new Error('MIGRATION_IDENTITY_INVALID');
        }
      }
      const obligationPayloadHash=await sha256(obligationKey);
      const terminalPayloadHash=await sha256(`${obligationKey}|${candidateSha}|${mainSha}|${productionReadbackMode}|${productionRunId??''}|${productionObservedSha}|${productionDeployId??''}|${projectionRunId??''}|${JSON.stringify(expectedMigrations)}|${JSON.stringify(providerReadbacks)}`);
      const one=(value:any)=>Array.isArray(value)?value[0]:value;

      let migrationReadback:any={
        contract:'powerhouse-supabase-migration-readback-v1',
        required:false,
        all_matched:true,
        expected_count:0,
        matched_count:0,
        migrations:[]
      };
      if(migrationReadbackRequired){
        const verified=await client.rpc('powerhouse_supabase_migration_readback_v1',{p_expected:expectedMigrations});
        if(verified.error)throw new Error(`MIGRATION_READBACK_FAILED:${verified.error.message}`);
        migrationReadback=one(verified.data);
        if(!migrationReadback||migrationReadback.all_matched!==true
          || Number(migrationReadback.expected_count)!==expectedMigrations.length
          || Number(migrationReadback.matched_count)!==expectedMigrations.length){
          throw new Error('MIGRATION_LEDGER_IDENTITY_MISMATCH');
        }
        migrationReadback={...migrationReadback,required:true};
      }

      let {data:obligation,error:obligationError}=await client.rpc('brain_create_obligation',{
        p_obligation_type:'CONTROL_PLANE_DELIVERY',
        p_capability_id:'powerhouse.control-plane',
        p_business_entity:obligationKey,
        p_business_period:'canonical-v1',
        p_business_timezone:'Europe/Amsterdam',
        p_payload_sha256:obligationPayloadHash,
        p_change_id:mainSha,
        p_owner:actor
      });
      if(obligationError)throw new Error(`OBLIGATION_CREATE_FAILED:${obligationError.message}`);
      obligation=one(obligation);
      if(!obligation?.id)throw new Error('OBLIGATION_CREATE_READBACK_MISSING');

      const baseEvidence={
        contract:'powerhouse-control-plane-vertical-slice-v1',
        obligation_id:obligationKey,
        candidate_head_sha:candidateSha,
        main_sha:mainSha,
        production_readback_mode:productionReadbackMode,
        production_readback_run_id:productionRunId,
        production_observed_sha:productionObservedSha,
        production_deploy_id:productionDeployId,
        production_readback_verified:productionReadbackMode==='canonical_run'||terminal.production_readback_verified===true,
        skill_projection_required:projectionRequired,
        skill_projection_run_id:projectionRunId,
        learning_status:learningStatus,
        policy_version:policyVersion,
        skill_version:skillVersion,
        outcome_verified:true,
        github_workflow_run_id:Number(terminal.github_workflow_run_id||0)||null,
        oidc_repository:terminal.oidc_repository||null,
        oidc_workflow_ref:terminal.oidc_workflow_ref||null,
        actor,
        migration_readback_required:migrationReadbackRequired,
        expected_migrations:expectedMigrations,
        migration_readback:migrationReadback,
        migration_readback_verified:!migrationReadbackRequired||migrationReadback.all_matched===true,
        provider_readback_required:providerReadbackRequired,
        provider_readbacks:providerReadbacks,
        provider_readback_verified:!providerReadbackRequired||providerReadbacks.length>0,
        recorded_at:new Date().toISOString()
      };

      if(!['RUNNING','FULFILLED'].includes(String(obligation.state))){
        const transitioned=await client.rpc('brain_transition_obligation',{
          p_obligation_id:obligation.id,
          p_expected_version:Number(obligation.version),
          p_state:'RUNNING',
          p_owner:actor,
          p_evidence:{...(obligation.evidence||{}),...baseEvidence,state:'RUNNING'}
        });
        if(transitioned.error)throw new Error(`OBLIGATION_RUNNING_FAILED:${transitioned.error.message}`);
        obligation=one(transitioned.data);
      }

      let {data:operation,error:operationError}=await client.rpc('brain_create_operation',{
        p_capability_id:'agent:powerhouse-control-plane',
        p_operation_type:'TERMINALIZE',
        p_idempotency_key:`${obligationKey}:${mainSha}`,
        p_payload_sha256:terminalPayloadHash,
        p_change_id:mainSha,
        p_correlation_id:obligationKey
      });
      if(operationError)throw new Error(`OPERATION_CREATE_FAILED:${operationError.message}`);
      operation=one(operation);
      if(!operation?.id)throw new Error('OPERATION_CREATE_READBACK_MISSING');
      if(operation.status!=='VERIFIED'){
        const transitioned=await client.rpc('brain_transition_operation',{
          p_operation_id:operation.id,
          p_expected_version:Number(operation.version),
          p_status:'VERIFIED',
          p_dispatch_generation:null,
          p_remote_ref:productionReadbackMode==='canonical_run'
            ? `github-run:${productionRunId}`
            : productionReadbackMode==='github_main'
              ? `github-main:${productionObservedSha}`
              : `production-descendant:${productionObservedSha}:${productionDeployId}`,
          p_evidence:{...(operation.evidence||{}),...baseEvidence,terminal_verification:'VERIFIED'}
        });
        if(transitioned.error)throw new Error(`OPERATION_VERIFY_FAILED:${transitioned.error.message}`);
        operation=one(transitioned.data);
      }

      const idempotencyKey=`control-plane-terminal:${obligationKey}:${mainSha}`;
      const upsert=await client.from('brain_delivery_evidence').upsert({
        idempotency_key:idempotencyKey,
        change_id:mainSha,
        component_id:'powerhouse-control-plane',
        target:'supabase',
        status:'GREEN',
        error_class:null,
        remote_status:200,
        remote_ref:productionReadbackMode==='canonical_run'
          ? `github-run:${productionRunId}`
          : productionReadbackMode==='github_main'
            ? `github-main:${productionObservedSha}`
            : `production-descendant:${productionObservedSha}:${productionDeployId}`,
        candidate_identity:candidateSha,
        tested_identity:mainSha,
        payload_sha256:terminalPayloadHash,
        evidence:baseEvidence
      },{onConflict:'idempotency_key',ignoreDuplicates:true}).select('*').maybeSingle();
      if(upsert.error)throw new Error(`DELIVERY_EVIDENCE_WRITE_FAILED:${upsert.error.message}`);
      let evidence=upsert.data;
      if(!evidence){
        const read=await client.from('brain_delivery_evidence').select('*').eq('idempotency_key',idempotencyKey).maybeSingle();
        if(read.error)throw new Error(`DELIVERY_EVIDENCE_READ_FAILED:${read.error.message}`);
        evidence=read.data;
      }
      if(!evidence||evidence.candidate_identity!==candidateSha||evidence.tested_identity!==mainSha||evidence.status!=='GREEN')throw new Error('TERMINAL_EVIDENCE_READBACK_MISMATCH');

      const terminalIdentityChanged=obligation?.evidence?.main_sha!==mainSha
        || obligation?.evidence?.delivery_evidence_id!==evidence.id
        || obligation?.evidence?.operation_id!==operation.id;
      if(obligation.state!=='FULFILLED'||terminalIdentityChanged){
        const transitioned=await client.rpc('brain_transition_obligation',{
          p_obligation_id:obligation.id,
          p_expected_version:Number(obligation.version),
          p_state:'FULFILLED',
          p_owner:actor,
          p_evidence:{...(obligation.evidence||{}),...baseEvidence,state:'FULFILLED',delivery_evidence_id:evidence.id,operation_id:operation.id}
        });
        if(transitioned.error)throw new Error(`OBLIGATION_FULFILL_FAILED:${transitioned.error.message}`);
        obligation=one(transitioned.data);
      }
      const readback=await client.from('brain_obligations').select('id,state,version,evidence').eq('id',obligation.id).maybeSingle();
      if(readback.error)throw new Error(`OBLIGATION_READBACK_FAILED:${readback.error.message}`);
      if(readback.data?.state!=='FULFILLED'||readback.data?.evidence?.main_sha!==mainSha)throw new Error('OBLIGATION_TERMINAL_READBACK_MISMATCH');

      return json({datahub:'supabase:brain-control-plane',result:{
        ok:true,
        terminal_state:'FULFILLED',
        obligation_id:obligationKey,
        obligation_record_id:obligation.id,
        operation_id:operation.id,
        delivery_evidence_id:evidence.id,
        candidate_head_sha:candidateSha,
        main_sha:mainSha,
        production_readback_mode:productionReadbackMode,
        production_readback_run_id:productionRunId,
        production_observed_sha:productionObservedSha,
        production_deploy_id:productionDeployId,
        production_readback_verified:productionReadbackMode==='canonical_run'||terminal.production_readback_verified===true,
        skill_projection_run_id:projectionRunId,
        learning_status:learningStatus,
        migration_readback_required:migrationReadbackRequired,
        migration_readback_verified:!migrationReadbackRequired||migrationReadback.all_matched===true,
        migration_readback:migrationReadback,
        provider_readback_required:providerReadbackRequired,
        provider_readback_verified:!providerReadbackRequired||providerReadbacks.length>0,
        provider_readbacks:providerReadbacks,
        durable_readback_verified:true
      }},200);
    }catch(error){
      return json({error:'CONTROL_PLANE_TERMINAL_FAILED',detail:String((error as any)?.message||error).slice(0,500)},422);
    }
  }
  if(action==='learning_export'){
    const limit=Math.min(5000,Math.max(100,Number(body?.limit||5000)));
    const [{data:events,error:eventError},{data:outcomes,error:outcomeError}]=await Promise.all([
      client.from('growth_events').select('event_id,event_type,canonical,source,medium,campaign,occurred_at,payload').order('occurred_at',{ascending:false}).limit(limit),
      client.from('growth_outcomes').select('outcome_id,stage,canonical,occurred_at,revenue_eur,payload').order('occurred_at',{ascending:false}).limit(1000)
    ]);
    if(eventError||outcomeError)return json({error:'LEARNING_EXPORT_FAILED',detail:(eventError?.message||outcomeError?.message||'read failed').slice(0,300)},500);
    const normalized:any[]=[];
    for(const row of events||[]){const content_id=blogContentId(row.canonical,row.payload);if(!content_id)continue;normalized.push({event_id:String(row.event_id),occurred_at:row.occurred_at,content_id,content_type:String(row.payload?.content_type||'blog'),channel:String(row.payload?.channel||row.source||'website'),source:row.source||'',medium:row.medium||'',campaign:row.campaign||'',event_type:eventType(row.event_type),value:0,journey_id:null,order_id:null,attribution:null});}
    for(const row of outcomes||[]){const content_id=blogContentId(row.canonical,row.payload);if(!content_id)continue;const stage=String(row.stage||'').toLowerCase();const commercialType=stage==='won_order'?'order':stage==='revenue'?'revenue':stage==='qualified_lead'?'qualified_lead':stage==='lead'?'lead':stage==='proposal'||stage==='appointment'?'opportunity':'lead';normalized.push({event_id:`outcome:${row.outcome_id}`,occurred_at:row.occurred_at,content_id,content_type:String(row.payload?.content_type||'blog'),channel:String(row.payload?.channel||'website'),source:'commercial-outcome',medium:'',campaign:'',event_type:commercialType,value:commercialType==='revenue'?Number(row.revenue_eur||0):0,journey_id:null,order_id:String(row.payload?.order_id||row.outcome_id),attribution:String(row.payload?.attribution||'last_touch')});}
    return json({version:1,generated_at:new Date().toISOString(),events:normalized,counts:{source_events:(events||[]).length,source_outcomes:(outcomes||[]).length,normalized:normalized.length}},200);
  }
  if(action==='status'){
    const [{count:eventCount,error:eventError},{count:outcomeCount,error:outcomeError},{count:queuedCount,error:queueError}]=await Promise.all([
      client.from('growth_events').select('*',{count:'exact',head:true}),
      client.from('growth_outcomes').select('*',{count:'exact',head:true}),
      client.from('growth_brain_queue').select('*',{count:'exact',head:true}).neq('state','DELIVERED')
    ]);
    if(eventError||outcomeError||queueError)return json({error:'STATUS_READ_FAILED'},500);
    return json({datahub:'supabase:growth',events:eventCount||0,outcomes:outcomeCount||0,brain_queue_open:queuedCount||0},200);
  }
  return json({error:'INVALID_ACTION'},400);
});