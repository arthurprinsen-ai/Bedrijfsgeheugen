// The day decision is taken around midnight, before the Mira video exists, so
// Instagram starts as "hold: EXACT_FINAL_MEDIA_PROOF_REQUIRED". Once the original
// router has verified the exact video, the same orchestrator must decide again.
// This only wakes the orchestrator; it approves nothing and sends nothing.
const clean=v=>String(v??'').trim();
export function planLateInstagramProofRebootstrap({decision=null,obligation=null,job=null,capabilityConsumed=false}={}){
  const no=reason=>({eligible:false,reason});
  if(clean(decision?.channel)!=='instagram_company'||clean(decision?.state)!=='blocked'||clean(decision?.decision)!=='hold'
    ||clean(decision?.delivery_evidence?.capability_reason)!=='EXACT_FINAL_MEDIA_PROOF_REQUIRED')return no('NOT_HELD_FOR_MEDIA_PROOF');
  if(clean(decision.delivery_ref)||clean(obligation?.external_id)||obligation?.published_at||obligation?.live_proven_at
    ||decision.delivery_evidence?.possible_provider_side_effect===true||decision.delivery_evidence?.republish_forbidden===true
    ||obligation?.evidence?.republish_forbidden===true||capabilityConsumed===true)return no('PROVIDER_EFFECT_POSSIBLE');
  if(clean(job?.status)!=='PROOF_VERIFIED'||job?.proof_manifest?.exact_final_media_proven!==true
    ||clean(job.proof_manifest.identity_gate_result)!=='PASS'||job.proof_manifest.temporal_proof?.verified!==true
    ||!/^[0-9a-f]{64}$/.test(clean(job.proof_manifest.final_media_sha256)))return no('MEDIA_NOT_VERIFIED_YET');
  if(clean(obligation?.evidence?.final_media_sha256)!==clean(job.proof_manifest.final_media_sha256))return no('OBLIGATION_PROOF_NOT_BOUND');
  return {eligible:true,reason:'VERIFIED_MEDIA_ARRIVED_AFTER_DECISION'};
}
