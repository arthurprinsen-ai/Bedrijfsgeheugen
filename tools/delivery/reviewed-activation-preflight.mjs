import {createHash} from 'node:crypto';
import {reviewExclusiveRulesetProposal,exclusiveRulesetProposalBytes} from './reviewed-exclusive-ruleset.mjs';
const REPO='arthurprinsen-ai/Bedrijfsgeheugen';
const sha40=/^[a-f0-9]{40}$/;
const sha256=v=>createHash('sha256').update(v).digest('hex');
// Review-only. Never authorizes or calls a provider mutation. A receipt supplied
// by the caller is an observation to classify, not an authenticated approval.
export function reviewActivationPreflight({proposal,expectedDigest,expectedMainSha,readReceipt}={}){
 const result=(state)=>Object.freeze({state,reviewOnly:true,activationAuthorized:false,mutationAuthority:false,providerEnforced:false});
 if(typeof expectedMainSha!=='string'||!sha40.test(expectedMainSha))return result('MAIN_EPOCH_UNPROVEN');
 if(typeof proposal!=='string'||typeof expectedDigest!=='string'||sha256(proposal)!==expectedDigest||sha256(exclusiveRulesetProposalBytes())!==expectedDigest)return result('CANONICAL_PROPOSAL_DIGEST_UNPROVEN');
 if(reviewExclusiveRulesetProposal(proposal).state!=='EXACT_PROPOSAL_SHAPE_REVIEW_ONLY')return result('PROPOSAL_SHAPE_DENIED');
 const r=readReceipt;
 if(r?.state!=='SCOPED_READ_TOKEN_REVOKED_AUTHORITY_UNPROVEN'||r.repository!==REPO||r.appId!==5916428||r.installationId!==185660155||r.expectedMainSha!==expectedMainSha||r.scopeVerified!==true||r.revocationVerified!==true||r.exclusiveWriterVerified!==false||r.mutationAuthority!==false)return result('SCOPED_READ_RECEIPT_UNPROVEN');
 if(r.fenceState==='DEDICATED_CONTEXT_MISSING')return result('DEDICATED_CONTEXT_MISSING_REVIEW_ONLY');
 if(r.fenceState!=='NATIVE_CONTEXT_BOUND_EXCLUSIVE_WRITER_UNPROVEN')return result('NATIVE_PROTECTION_UNPROVEN');
 return result('EXCLUSIVE_WRITER_ACTIVATION_REVIEW_REQUIRED');
}
