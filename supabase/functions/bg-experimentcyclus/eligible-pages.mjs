// Original worker's cheap pre-model floor, not a population or assignment proof.
export const MIN_RECEIPT_SESSIONS=100;
export const PRECHECK_CONTRACT='bg-cro-consented-receipt-pages-v1';
const DAY=86400000;
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const canonicalPath=p=>typeof p==='string' && p.length<=300 && /^\/[a-zA-Z0-9/_-]*$/.test(p) && !p.includes('//') && !/^\/(en\/)?(404|intern|portaal|portal|admin)(\/|$)/i.test(p);
export function selectReceiptSessionPages(proof, measuredPages, now=Date.now()){
 const unavailable=reason=>({status:'MEASUREMENT_REPAIR_REQUIRED',reason,pages:[],counts:new Map(),maximumObservedSessions:null});
 const start=Date.parse(proof?.window_start),end=Date.parse(proof?.window_end);
 const expectedEnd=Math.floor(now/DAY)*DAY;
 if(proof?.contract!==PRECHECK_CONTRACT||proof.minimum_sessions!==MIN_RECEIPT_SESSIONS||
  !Number.isFinite(now)||start!==end-28*DAY||end!==expectedEnd||
  !nat(proof.maximum_observed_sessions)||!Array.isArray(proof.pages)||proof.pages.length>25||!Array.isArray(measuredPages))return unavailable('MISSING_OR_STALE_RECEIPT_SESSION_PROJECTION');
 const counts=new Map();
 for(const row of proof.pages){
  if(!canonicalPath(row?.pad)||!nat(row.consented_receipt_sessions)||row.consented_receipt_sessions<MIN_RECEIPT_SESSIONS||
   row.consented_receipt_sessions>proof.maximum_observed_sessions||counts.has(row.pad))return unavailable('INVALID_RECEIPT_SESSION_PROJECTION');
  counts.set(row.pad,row.consented_receipt_sessions);
 }
 if((proof.maximum_observed_sessions>=MIN_RECEIPT_SESSIONS)!==(counts.size>0)||
  (counts.size&&Math.max(...counts.values())!==proof.maximum_observed_sessions))return unavailable('INCONSISTENT_RECEIPT_SESSION_PROJECTION');
 if(!counts.size)return {status:'INSUFFICIENT_CONSENTED_PAGE_TRAFFIC',reason:'NO_PAGE_MEETS_CONSENTED_RECEIPT_SESSION_FLOOR',pages:[],counts,maximumObservedSessions:proof.maximum_observed_sessions};
 const seen=new Set(),pages=[];
 for(const page of measuredPages){
  if(!counts.has(page?.pad)||seen.has(page.pad))continue;
  seen.add(page.pad);pages.push({...page,consented_receipt_sessions_28d:counts.get(page.pad)});
  if(pages.length===25)break;
 }
 if(!pages.length)return unavailable('RECEIPT_PAGES_NOT_IN_ORIGINAL_MEASUREMENT_SOURCE');
 return {status:'COARSE_FLOOR_MET',reason:'PROSPECTIVE_DESIGN_AND_ASSIGNMENT_STILL_REQUIRED',pages,counts,maximumObservedSessions:proof.maximum_observed_sessions};
}
export function proposalFitsReceiptFloor(proposal,selection){
 if(selection?.status!=='COARSE_FLOOR_MET'||!selection.pages.some(p=>p.pad===proposal?.pagina))return false;
 const n=proposal.min_steekproef,days=proposal.looptijd_dagen;
 return nat(n)&&n>=50&&n<=500&&nat(days)&&days>=7&&days<=60&&
  Math.floor(selection.counts.get(proposal.pagina)*days/28)>=2*n;
}
