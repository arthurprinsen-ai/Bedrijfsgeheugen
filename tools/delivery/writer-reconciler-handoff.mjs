// Advisory handoff for the existing original writer; no dispatch or lease mutation.
import { createHash } from 'node:crypto';
import { planOriginalWriterRecovery } from './writer-reconciler-adapters.mjs';
const fields=['repository','prNumber','owner','obligation','branch','head','main','revision','grantReceipt','observedGeneration'];
const digest=h=>createHash('sha256').update(JSON.stringify(fields.map(k=>h[k]))).digest('hex');
const stopped=state=>Object.freeze({state,mutationAuthority:false,dispatched:false,brainAck:false});
export async function prepareOriginalWriterHandoff(options){
 const result=await planOriginalWriterRecovery(options);
 if(result.state!=='ORIGINAL_OWNER_HANDOFF_REQUIRED')return stopped(result.state);
 const identity=Object.freeze({...result.handoff});
 return Object.freeze({...stopped('HANDOFF_PREPARED'),identity,idempotencyKey:digest(identity)});
}
// Caller must provide fresh, independently authenticated readers, not cached evidence.
export async function revalidateOriginalWriterHandoff(envelope, options){
 if(envelope?.state!=='HANDOFF_PREPARED'||!envelope.identity||envelope.idempotencyKey!==digest(envelope.identity))return stopped('INVALID_HANDOFF');
 const fresh=await prepareOriginalWriterHandoff(options);
 if(fresh.state!=='HANDOFF_PREPARED')return fresh;
 if(fresh.idempotencyKey!==envelope.idempotencyKey)return stopped('HANDOFF_EVIDENCE_CHANGED');
 return Object.freeze({...stopped('ORIGINAL_WRITER_REVIEW_REQUIRED'),identity:fresh.identity,idempotencyKey:fresh.idempotencyKey});
}
