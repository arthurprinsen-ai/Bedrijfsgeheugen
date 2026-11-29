import {createProtectedGrantReader} from './writer-protected-grant-reader.mjs';
import {prepareOriginalWriterHandoff,revalidateOriginalWriterHandoff} from './writer-reconciler-handoff.mjs';
export async function reconcileReviewedWriter({github,manifest,manifestBytes,policyBytes,checkoutSha,invocationSha,readOnlyQuery,clock=Date.now}){
 const candidate={repository:'arthurprinsen-ai/Bedrijfsgeheugen',prNumber:manifest.prNumber,owner:manifest.ownerGrant?.owner,obligation:manifest.obligation,branch:manifest.branch,head:manifest.expectedHead,main:checkoutSha,revision:manifest.ownerGrant?.revision};
 const readApprovedOwnerGrant=createProtectedGrantReader({github,checkoutSha,invocationSha,policyBytes,manifestBytes,clock});
 const options={candidate,github,readApprovedOwnerGrant,readOnlyQuery,clock};
 const envelope=await prepareOriginalWriterHandoff(options);
 if(envelope.state!=='HANDOFF_PREPARED')return envelope;
 return revalidateOriginalWriterHandoff(envelope,options);
}
