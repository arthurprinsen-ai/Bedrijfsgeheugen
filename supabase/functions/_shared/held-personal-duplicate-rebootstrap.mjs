const clean = value => String(value ?? '').trim();

// A rejected personal story may be retried by the EXISTING content orchestrator
// only when the original provider-bound operation is proved to have had NO
// side effect, and there is an evidence-backed alternative worth selecting.
// This never approves a post, generates a new fictional experience or bypasses
// the independent provider/identity/semantic-uniqueness prepublish gates.
export function shouldRebootstrapHeldPersonalDuplicate(decision,obligation,recommendations=[],runDate='') {
  if(clean(decision?.channel)!=='linkedin_personal' ||
      clean(decision?.state)!=='blocked' || clean(decision?.decision)!=='hold' ||
      clean(decision?.delivery_ref) ||
      clean(obligation?.channel)!=='linkedin_personal' ||
      clean(obligation?.status)!=='BLOCKED' ||
      clean(obligation?.external_id)) return false;
  const reason=clean(obligation?.last_error);
  const oe=obligation?.evidence || {},de=decision?.delivery_evidence || {};
  if(!reason.startsWith('GLOBAL_POST_DUPLICATE_BLOCKED:') ||
     oe.global_uniqueness_gate!=='blocked' ||
     oe.publication_authority?.issued!==true ||
     oe.publication_authority?.consumed!==false) return false;
  for(const e of [oe,de]){
    if(e.possible_provider_side_effect===true ||
       e.provider_create_success===true ||
       e.provider_publication_ack_verified===true ||
       e.provider_truth_verified===true ||
       e.republish_forbidden===true) return false;
  }
  const rejected=new Set([
    ...(Array.isArray(oe.rejected_recommendation_ids)?oe.rejected_recommendation_ids:[]),
    ...(Array.isArray(de.rejected_recommendation_ids)?de.rejected_recommendation_ids:[]),
    oe.personal_source_recommendation_id,oe.fallback_recommendation_id,
    de.personal_source_recommendation_id,de.fallback_recommendation_id
  ].map(clean).filter(Boolean));
  const eligible=(Array.isArray(recommendations)?recommendations:[])
    .filter(r=>['suggested','accepted'].includes(clean(r?.status)));
  // If there are viable alternatives, choose them using the EXISTING publisher
  // with the daily one-time capability, never a new external sender.
  if(eligible.some(r=>clean(r.recommendation_id)&&!rejected.has(clean(r.recommendation_id)))) return true;
  // First failure: allow the existing orchestrator to seed its bounded,
  // idempotent source reserve once. When all reserved stories are exhausted,
  // stop replaying rather than looping on the same known-duplicate content.
  const reserve=eligible.some(r=>clean(r.dedupe_key).startsWith('founder-proof-reserve:'+runDate+':'));
  const n=Number(obligation?.recovery_attempts ?? 0);
  return !reserve && Number.isFinite(n) && n>=0 && n<3;
}


// A new, source-exact, verified personal user-fact can arrive AFTER the
// canonical personal decision was held for missing truth. The original
// supervisor may wake the original orchestrator ONCE, never a publisher.
// The original orchestrator independently revalidates the same real source,
// final copy, identity and one-time provider authority.
import {personalFirstPersonSourceViolations} from './personal-first-person-story-gate.mjs';
import {normalizeRecommendationEvidence} from './recommendation-evidence-normalization.mjs';

export function planVerifiedLatePersonalSourceRebootstrap({
  decision=null,obligation=null,recommendations=[],runDate='',
  capabilityConsumed=false
}={}){
  const deny=reason=>({eligible:false,reason,source_recommendation_id:null});
  if(!/^\d{4}-\d{2}-\d{2}$/.test(clean(runDate)))return deny('DATE_INVALID');
  if(clean(decision?.channel)!=='linkedin_personal'||clean(decision?.decision)!=='hold'||
     clean(decision?.state)!=='blocked')return deny('NOT_ORIGINAL_HELD_PERSONAL');
  const de=decision?.delivery_evidence||{},oe=obligation?.evidence||{};
  if(clean(de.capability_reason)!=='PERSONAL_TRUTH_SOURCE_UNVERIFIED')
    return deny('NOT_PERSONAL_MISSING_SOURCE');
  if(clean(obligation?.channel)!=='linkedin_personal'||
     !['PLANNED','GENERATED','BLOCKED','FAILED'].includes(clean(obligation?.status)))
    return deny('ORIGINAL_OBLIGATION_INELIGIBLE');
  if(capabilityConsumed || clean(decision.delivery_ref)||clean(obligation?.external_id)||
     clean(obligation?.published_at)||clean(obligation?.live_proven_at))
    return deny('PROVIDER_AUTHORITY_OR_SIDE_EFFECT_PRESENT');
  for(const e of [de,oe]){
    if(e?.possible_provider_side_effect===true ||e?.provider_create_success===true||
       e?.provider_publication_ack_verified===true||e?.provider_truth_verified===true||
       e?.republish_forbidden===true) return deny('POSSIBLE_PROVIDER_SIDE_EFFECT');
  }
  const previous=Date.parse(clean(decision?.updated_at));
  if(!Number.isFinite(previous))return deny('DECISION_TIMESTAMP_UNPROVEN');
  const rejected = new Set([de.personal_source_recommendation_id,oe.personal_source_recommendation_id,
    ...(Array.isArray(de.rejected_recommendation_ids)?de.rejected_recommendation_ids:[]),
    ...(Array.isArray(oe.rejected_recommendation_ids)?oe.rejected_recommendation_ids:[])
  ].map(clean).filter(Boolean));
  for(const row of Array.isArray(recommendations)?recommendations:[]){
    const e=row?.evidence||{},id=clean(row?.recommendation_id);
    if(!id || rejected.has(id)||clean(row?.target_channel)!=='linkedin_personal'||
       clean(row?.run_date)!==runDate||!['suggested','accepted'].includes(clean(row?.status))||
       clean(e.source_kind)!=='verified_personal_source' ||
       clean(e.identity_contract)!=='arthur-personal-linkedin-identity-v4'||
       clean(e.identity_gate_version)!=='channel-identity-hard-gate-v3')continue;
    const arrived=Date.parse(clean(row?.updated_at));
    if(!Number.isFinite(arrived)||arrived<=previous)continue;
    // This is the shared original first-person source verifier, not a
    // synthetic status flag or copied news/article as a personal event.
    if(personalFirstPersonSourceViolations(e,runDate).length)continue;
    return {eligible:true,reason:'VERIFIED_USER_FACT_ARRIVED_AFTER_HELD_DECISION',
      source_recommendation_id:id};
  }
  return deny('NO_NEW_ELIGIBLE_UNCONSUMED_USER_FACT');
}

// A day held for a missing source used to stay empty: nothing asked the selector
// again. Retry the EXISTING orchestrator once an hour while nothing was sent.
// The selector and every source, copy and duplicate gate still decide.
export const MISSING_PERSONAL_SOURCE_RETRY_MS=55*60*1000;
export function planMissingPersonalSourceRetry({
  decision=null,obligation=null,runDate='',now='',capabilityConsumed=false
}={}){
  const deny=reason=>({eligible:false,reason});
  const at=Date.parse(clean(now));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(clean(runDate))||!Number.isFinite(at))return deny('DATE_INVALID');
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam'}).format(new Date(at));
  if(clean(runDate)!==today)return deny('NOT_CURRENT_DAY');
  if(clean(decision?.channel)!=='linkedin_personal'||clean(decision?.decision)!=='hold'||
     clean(decision?.state)!=='blocked')return deny('NOT_ORIGINAL_HELD_PERSONAL');
  const de=decision?.delivery_evidence||{},oe=obligation?.evidence||{};
  if(!['PERSONAL_TRUTH_SOURCE_UNVERIFIED','NO_UNIQUE_VERIFIED_PERSONAL_SOURCE'].includes(clean(de.capability_reason)))
    return deny('NOT_PERSONAL_MISSING_SOURCE');
  if(clean(obligation?.channel)!=='linkedin_personal'||
     !['PLANNED','GENERATED','BLOCKED'].includes(clean(obligation?.status)))
    return deny('ORIGINAL_OBLIGATION_INELIGIBLE');
  if(capabilityConsumed||clean(decision.delivery_ref)||clean(obligation?.external_id)||
     clean(obligation?.published_at)||clean(obligation?.live_proven_at))
    return deny('PROVIDER_AUTHORITY_OR_SIDE_EFFECT_PRESENT');
  for(const e of [de,oe]){
    if(e?.possible_provider_side_effect===true||e?.provider_create_success===true||
       e?.provider_publication_ack_verified===true||e?.provider_truth_verified===true||
       e?.republish_forbidden===true)return deny('POSSIBLE_PROVIDER_SIDE_EFFECT');
  }
  const previous=Date.parse(clean(decision?.updated_at));
  if(!Number.isFinite(previous))return deny('DECISION_TIMESTAMP_UNPROVEN');
  if(at-previous<MISSING_PERSONAL_SOURCE_RETRY_MS)return deny('RETRY_COOLDOWN');
  return {eligible:true,reason:'MISSING_SOURCE_HOURLY_RETRY'};
}

// The last source check can refuse a day although the stored source is valid (25 Dec 2026:
// evidence saved as JSON text). Ask the EXISTING orchestrator again, at most once an hour,
// only when that same source passes the unchanged verifier now and nothing was sent.
export function planPersonalSourceTruthRecheck({
  decision=null,obligation=null,recommendation=null,runDate='',now='',capabilityConsumed=false
}={}){
  const deny=reason=>({eligible:false,reason});
  const at=Date.parse(clean(now));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(clean(runDate))||!Number.isFinite(at))return deny('DATE_INVALID');
  if(clean(runDate)!==new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam'}).format(new Date(at)))
    return deny('NOT_CURRENT_DAY');
  const de=decision?.delivery_evidence||{},oe=obligation?.evidence||{};
  if(clean(decision?.channel)!=='linkedin_personal'||clean(decision?.decision)!=='publish'||
     clean(decision?.state)!=='blocked'||clean(de.error)!=='PERSONAL_EDITORIAL_CONTRACT_FAILED'||
     !Array.isArray(de.violations)||!de.violations.some(code=>['PERSONAL_ORIGINAL_SOURCE_TRUTH_FAILED','PERSONAL_ORIGINAL_SOURCE_REVISION_DRIFT'].includes(code)))
    return deny('NOT_SOURCE_TRUTH_REFUSAL');
  if(clean(obligation?.channel)!=='linkedin_personal'||clean(obligation?.status)!=='BLOCKED')
    return deny('ORIGINAL_OBLIGATION_INELIGIBLE');
  if(capabilityConsumed||clean(decision.delivery_ref)||clean(obligation?.external_id)||
     clean(obligation?.published_at)||clean(obligation?.live_proven_at))
    return deny('PROVIDER_AUTHORITY_OR_SIDE_EFFECT_PRESENT');
  for(const e of [de,oe]){
    if(e?.possible_provider_side_effect===true||e?.provider_create_success===true||
       e?.provider_publication_ack_verified===true||e?.provider_truth_verified===true||
       e?.republish_forbidden===true)return deny('POSSIBLE_PROVIDER_SIDE_EFFECT');
  }
  if(de.violations.includes('PERSONAL_ORIGINAL_SOURCE_REVISION_DRIFT')){
    const pin=clean(de.personal_source_recommendation_id);
    const rejected=[...(Array.isArray(de.rejected_recommendation_ids)?de.rejected_recommendation_ids:[]),
      ...(Array.isArray(oe.rejected_recommendation_ids)?oe.rejected_recommendation_ids:[])].map(clean);
    if(!pin||pin!==clean(de.fallback_recommendation_id)||pin!==clean(oe.personal_source_recommendation_id)||
      pin!==clean(oe.fallback_recommendation_id)||rejected.includes(pin)||
      !Array.isArray(oe.violations)||!oe.violations.includes('PERSONAL_ORIGINAL_SOURCE_REVISION_DRIFT')||
      [de,oe].some(e=>e.provider_create_success!==false||e.possible_provider_side_effect!==false||
        (e.publication_authority?.issued===true&&e.publication_authority?.consumed!==false)||
        e.publication_authority?.consumed===true))
      return deny('SOURCE_REVISION_REFUSAL_UNPROVEN');
  }
  const source=normalizeRecommendationEvidence(recommendation);
  // The direct client returns a SQL date as a Date; compare its stored calendar day.
  const day=source?.run_date instanceof Date?source.run_date.toISOString().slice(0,10):clean(source?.run_date);
  if(!clean(source?.recommendation_id)||
     clean(source.recommendation_id)!==clean(de.personal_source_recommendation_id)||
     clean(source.target_channel)!=='linkedin_personal'||day!==clean(runDate)||
     !['suggested','accepted'].includes(clean(source.status))||
     personalFirstPersonSourceViolations(source.evidence||{},runDate).length)
    return deny('SOURCE_STILL_INVALID');
  const previous=Date.parse(clean(decision?.updated_at));
  if(!Number.isFinite(previous))return deny('DECISION_TIMESTAMP_UNPROVEN');
  if(at-previous<MISSING_PERSONAL_SOURCE_RETRY_MS)return deny('RETRY_COOLDOWN');
  return {eligible:true,reason:'SAME_SOURCE_PASSES_UNCHANGED_VERIFIER'};
}
