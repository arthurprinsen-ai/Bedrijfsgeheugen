import { createHash } from 'node:crypto';

// Candidate for the existing first-party scan + commercial intake owner.
// This request is not a qualified lead, email verification, or email delivery.
const ORIGIN='https://www.bedrijfsgeheugen.nl';
const CANONICAL=`${ORIGIN}/bedrijfsrisicoscan`;
const SOURCE='bedrijfsrisicoscan_report_request';
const VERSION='risk-scan-v1';
const DOMAINS=['strategy','market','customers','finance','people','knowledge','process','supplier','systems','cyber','data','ai','legal','change','continuity'];
const IDS=DOMAINS.flatMap(k=>[0,1,2].map(n=>`${k}-${n}`));
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
const digest=(value)=>createHash('sha256').update(value).digest('hex');
const allowedValue=v=>v==='?'||v==='NVT'||Number.isInteger(v)&&v>=0&&v<=3;
export function normalize(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('INVALID_REQUEST');
  const key=String(input.submissionKey||'').trim();
  if(!/^[a-zA-Z0-9._:-]{16,120}$/.test(key))throw new Error('INVALID_SUBMISSION_KEY');
  const email=typeof input.email==='string'?input.email.trim().toLowerCase():'';
  if(email.length>200||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||/[\r\n\x00]/.test(email))throw new Error('INVALID_EMAIL');
  if(input.reportRequested!==true)throw new Error('REPORT_REQUEST_REQUIRED');
  if(input.marketingOptIn!==undefined&&typeof input.marketingOptIn!=='boolean')throw new Error('INVALID_OPTIONAL_PERMISSION');
  if(!Array.isArray(input.answers)||input.answers.length!==IDS.length)throw new Error('COMPLETE_ALL_QUESTIONS');
  const answerMap=new Map();
  for(const a of input.answers){
    if(!a||!IDS.includes(a.id)||answerMap.has(a.id)||!allowedValue(a.value))throw new Error('INVALID_ANSWER');
    answerMap.set(a.id,a.value);
  }
  const answers=IDS.map(id=>({id,value:answerMap.get(id)}));
  const known=answers.filter(a=>typeof a.value==='number');
  const unknown=answers.filter(a=>a.value==='?').length;
  const na=answers.filter(a=>a.value==='NVT').length;
  const byDomain=Object.fromEntries(DOMAINS.map(d=>{const set=answers.filter(a=>a.id.startsWith(d+'-'));const values=set.filter(a=>typeof a.value==='number').map(a=>a.value);return [d,{known:values.length,unknown:set.filter(a=>a.value==='?').length,notApplicable:set.filter(a=>a.value==='NVT').length,risk:values.length?Math.round(100*(1-values.reduce((a,b)=>a+b,0)/values.length/3)):null}]}));
  const overall=known.length?Math.round(100*(1-known.reduce((a,b)=>a+b.value,0)/known.length/3)):null;
  const fingerprint=digest(JSON.stringify([VERSION,key,email,answers,input.marketingOptIn===true]));
  return {key,email,answers,byDomain,overall,known:known.length,unknown,na,marketingRequested:input.marketingOptIn===true,fingerprint};
}
function env(name){return globalThis.Netlify?.env?.get(name)||'';}
async function postOriginal(slug,payload){
  const base=env('BG_PORTAL_EU_SUPABASE_URL').replace(/\/$/,'');const token=env('BG_PORTAL_EU_SERVICE_TOKEN');
  if(!base||!token)return {ok:false,status:503};
  try{const res=await fetch(`${base}/functions/v1/${slug}`,{method:'POST',headers:{'content-type':'application/json','x-bg-service-token':token},body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)});return {ok:res.ok,status:res.status,body:await res.json().catch(()=>null)}}catch{return {ok:false,status:503}};
}
// Caller supplies a *tested, existing protected* ingress. The risk kind is an
// explicit proposed extension of powerhouse-scan-ingest, not the existing
// workshop kind. Without that extension the production adapter fails closed.
export function handler({postOriginalStore=postOriginal,now=()=>new Date().toISOString()}={}){
 return async req=>{
  if(req.method!=='POST')return response({ok:false,error:'METHOD_NOT_ALLOWED'},405);
  if(req.headers.get('origin')!==ORIGIN)return response({ok:false,error:'ORIGIN_FORBIDDEN'},403);
  const type=req.headers.get('content-type')||''; if(!type.startsWith('application/json'))return response({ok:false,error:'JSON_REQUIRED'},415);
  let input;try{const raw=await req.text();if(new TextEncoder().encode(raw).length>12000)return response({ok:false,error:'PAYLOAD_TOO_LARGE'},413);input=JSON.parse(raw)}catch{return response({ok:false,error:'INVALID_JSON'},400)};
  let item;try{item=normalize(input)}catch(e){return response({ok:false,error:String(e.message)},422)};
  const checkedAt=now();
  // No email in scan/events. Existing ingest must support the new risk contract
  // and immutable fingerprint and keep this separately out of maturity averages.
  const scan=await postOriginalStore('powerhouse-scan-ingest',{action:'risk_report_scan',canonical:CANONICAL,submission_key:item.key,scan:{version:VERSION,answers:item.answers,riskAssessment:{overall:item.overall,domains:item.byDomain,known:item.known,unknown:item.unknown,notApplicable:item.na},request_digest:digest(JSON.stringify([VERSION,item.key,item.answers]))}});
  if(scan.status===409)return response({ok:false,error:'SUBMISSION_CONFLICT'},409);
  if(!scan.ok||!scan.body?.stored||!scan.body?.scan_id||scan.body.submission_key!==item.key||scan.body.risk_contract!==VERSION)return response({ok:false,error:'SCAN_RECEIPT_REQUIRED',retryable:true},503);
  // The original legacy helper emits qualified_lead on every capture. Instead
  // request the SAME private store with a report-only purpose; no campaign send.
  const lead=await postOriginalStore('commercial-lead-ingest',{action:'lead',lead:{email:item.email,idempotency_key:`risk-report:${item.key}`,source:SOURCE,canonical:CANONICAL,attribution_root_key:`risk-report:${item.key}`,occurred_at:checkedAt,metadata:{submission_key:item.key,scan_id:scan.body.scan_id,report_version:VERSION,purpose:'requested_report_download',request_digest:item.fingerprint,report_requested:true,marketing_requested:item.marketingRequested,marketing_permission_verified:false,email_verified:false,qualification_status:'not_qualified',privacy_notice_version:'risk-report-20270102-v1',requested_at:checkedAt}}});
  if(lead.status===409)return response({ok:false,error:'SUBMISSION_CONFLICT'},409);
  if(!lead.ok||!lead.body?.stored||!lead.body?.lead?.lead_id||lead.body.lead.idempotency_key!==`risk-report:${item.key}`||lead.body.report_request_contract!==VERSION)return response({ok:false,error:'LEAD_RECEIPT_REQUIRED',retryable:true},503);
  return response({ok:true,reportReady:true,requestId:lead.body.lead.lead_id,reportVersion:VERSION,emailVerified:false,delivery:'download'});
 };
}
export default handler();
export const config={path:'/api/bedrijfsrisicoscan-rapport',rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:6}};
