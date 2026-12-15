// Receipt reducer only. It cannot grant permissions or execute a writer.
import { createHash } from 'node:crypto';
export const RECOVERY_STAGES=Object.freeze(['DETECTED','OWNER_VERIFIED','SCOPE_LOCKED','APPROVED','LEASE_ACQUIRED','PATCH_APPLIED','CHECKS_PASSED','LIVE_VERIFIED','CLOSED_LOOP']);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const path=x=>typeof x==='string'&&x.length>0&&!/[\x00-\x1f\x7f]/.test(x)&&!x.startsWith('/')&&x.split('/').every(p=>p&&p!=='.'&&p!=='..');
export function recoveryScopeHash(s){
 if(!s||typeof s.repo!=='string'||!s.repo.includes('/')||!Number.isSafeInteger(s.pr)||s.pr<1||!s.owner||!s.obligation||!s.branch||![s.head,s.base,s.main].every(sha)||!digest(s.patchHash)||!Array.isArray(s.paths)||!s.paths.length||!s.paths.every(path)||new Set(s.paths).size!==s.paths.length)throw Error('RECOVERY_SCOPE_INVALID');
 return createHash('sha256').update(JSON.stringify([s.repo,s.pr,s.owner,s.obligation,s.branch,s.head,s.base,s.main,s.patchHash,[...s.paths].sort()])).digest('hex');
}
export async function reduceRecoveryReceipts({scope,receipts=[],verifyReceipt}={}){
 const result=(status,verified,reason)=>({status,verified,next:RECOVERY_STAGES[verified.length]??null,reason,mutationAuthority:false,mergeAuthority:false});
 let scopeHash;try{scopeHash=recoveryScopeHash(scope);}catch{return result('HOLD',[],'SCOPE_UNPROVEN');}
 if(typeof verifyReceipt!=='function'||!Array.isArray(receipts)||receipts.length>RECOVERY_STAGES.length)return result('HOLD',[],'TRUSTED_RECEIPT_VERIFIER_REQUIRED');
 const accepted=[],ids=new Set();let last=-Infinity,previous=null;
 for(const [i,r] of receipts.entries()){
  const t=Date.parse(r?.observedAt??'');if(r?.stage!==RECOVERY_STAGES[i]||r.scopeHash!==scopeHash||typeof r.id!=='string'||!r.id||ids.has(r.id)||!Number.isFinite(t)||t<last||r.previousReceipt!==previous)return result('HOLD',accepted,'RECEIPT_CHAIN_UNPROVEN');
  if(r.stage==='APPROVED'&&(!r.reviewer||r.reviewer===scope.owner))return result('HOLD',accepted,'INDEPENDENT_APPROVAL_REQUIRED');
  if(r.stage==='LEASE_ACQUIRED'&&(!r.leaseId||!Number.isSafeInteger(r.generation)||r.generation<1||!Number.isFinite(Date.parse(r.expiresAt??''))||Date.parse(r.expiresAt)<=t))return result('HOLD',accepted,'LEASE_PROOF_UNPROVEN');
  const lease=receipts[4],patch=receipts[5];
  if(r.stage==='PATCH_APPLIED'&&(!sha(r.newHead)||r.newHead===scope.head||r.previousHead!==scope.head||r.leaseId!==lease?.leaseId||r.generation!==lease?.generation||Date.parse(lease?.expiresAt??'')<=t))return result('HOLD',accepted,'EXACT_CAS_UNPROVEN');
  if(r.stage==='CHECKS_PASSED'&&(r.head!==patch?.newHead||!['test','hygiene / admission','CodeQL javascript-typescript','CodeQL python'].every(k=>r.checks?.[k]==='success')||!r.reviewer||r.reviewer===scope.owner))return result('HOLD',accepted,'EXACT_CHECKS_REVIEW_UNPROVEN');
  if(r.stage==='LIVE_VERIFIED'&&(r.head!==patch?.newHead||!sha(r.mergeSha)||!r.productionReceipt))return result('HOLD',accepted,'PROTECTED_PRODUCTION_PROOF_REQUIRED');
  if(r.stage==='CLOSED_LOOP'&&(r.leaseId!==lease?.leaseId||r.generation!==lease?.generation||!r.releaseReceipt||!r.brainReceipt||r.mergeSha!==receipts[7]?.mergeSha))return result('HOLD',accepted,'TERMINAL_WRITEBACK_UNPROVEN');
  let verified=false;try{verified=await verifyReceipt(r,scope)===true;}catch{}if(!verified)return result('HOLD',accepted,'INDEPENDENT_RECEIPT_UNVERIFIED');
  ids.add(r.id);last=t;previous=r.id;accepted.push(r.stage);
 }
 return result(accepted.length===RECOVERY_STAGES.length?'CLOSED_LOOP_PROVEN':'AWAITING_EVIDENCE',accepted,null);
}

export function observeApprovedWriterPaths(policy){
 const valid=policy?.contract==='brain-writer-approved-paths-v1'&&Array.isArray(policy.paths)&&policy.paths.every(path)&&new Set(policy.paths).size===policy.paths.length;
 return {status:!valid?'TRUSTED_PATH_POLICY_UNPROVEN':policy.paths.length===0?'NO_APPROVED_WRITER_PATHS':'TRUSTED_NATIVE_RECEIPTS_REQUIRED',observedStage:null,mutationAuthority:false,receiptAdaptersWired:false};
}
