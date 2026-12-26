/** Exact-source completion of the ORIGINAL 24/48/72h social measurement obligation.
 * This is an ACK of an observed metric, never a causal experiment winner, 
 * revenue receipt, new publisher, or permission to re-send a post. */
export const OBSERVED_WINDOW_HANDOFF='OBSERVED_WINDOW_HANDOFF';
export const SOCIAL_WINDOW_HANDOFF_TYPES=Object.freeze([
  'MISSED_OBLIGATION','UNVERIFIED_OR_PARTIAL_WINDOW',OBSERVED_WINDOW_HANDOFF
]);
const fields=['impressions','reach','likes','reactions','comments','shares','saves','clicks','views'];
const legacy={impressions:'Impressions',reach:'Reach',reactions:'Reactions',
  comments:'Comments',shares:'Shares',saves:'Saves',views:'Views'};
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const millis=v=>{const n=Date.parse(String(v||''));return Number.isFinite(n)?n:null;};
const read=(metrics,key)=>metrics?.[key]??metrics?.[legacy[key]];
/** LinkedIn returns only the reaction total for a personal profile. Owner decision
 * 26 Dec 2026: that exact, scope-labelled count may be evaluated as reactions only.
 * Any other field, source or partial scope stays unqualified. */
export const REACTIONS_ONLY_SCOPE='reactions_only';
export function isReactionsOnlyPersonalSnapshot(s,externalPostId){
  const m=s?.metrics||{};
  const id=String(s?.source_event_id??s?.sourceEventId??'');
  return String(s?.data_quality??s?.dataQuality??'')==='OBSERVED_PARTIAL_SCOPE'&&
    s?.source==='composio-linkedin'&&
    /^urn:li:(share|ugcPost):[0-9]+$/.test(String(externalPostId||''))&&
    id.startsWith('composio:linkedin:'+externalPostId+':')&&
    m.metric_scope===REACTIONS_ONLY_SCOPE&&valid(m.reactions)&&
    fields.every(key=>key==='reactions'||read(m,key)===undefined||read(m,key)===null);
}
/** Linked Windsor company analytics can be used as ORIGINAL observed-window evidence
 * only when the source, exact live provider URN, organization and independent
 * provider-author proof all agree. A provider-date rollup or partial-scope
 * observation is never promoted to an exact post window. */
export function isSourceQualifiedSocialSnapshot(s,externalPostId){
  if(isReactionsOnlyPersonalSnapshot(s,externalPostId))return true;
  const quality=String(s?.data_quality??s?.dataQuality??'');
  // A provider label alone is not a metric. Historical snapshots may carry
  // data_quality=OBSERVED with metrics={}; those must not monopolize the hourly
  // evaluation window or create an all-null apparent success.
  if(['OBSERVED','PROVIDER_OBSERVED'].includes(quality))
    return fields.some(key=>valid(read(s?.metrics,key)));
  if(quality!=='PROVIDER_OBSERVED_LINKED'||!externalPostId||
    s?.source!=='windsor-linkedin-company')return false;
  const id=String(s?.source_event_id??s?.sourceEventId??'');
  const m=s?.metrics||{};
  return id.startsWith('windsor:linkedin-company:'+externalPostId+':')&&
    m.provider_post_urn===externalPostId&&
    m.provider_organization_urn==='urn:li:organization:18234216'&&
    m.independent_proof==='EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT'&&
    ['PROVIDER_OBSERVED','PROVIDER_OBSERVED_UNLINKED'].includes(m.source_quality_before_link)&&
    m.scope==='company_post_analytics'&&
    typeof m.impressions==='number'&&Number.isFinite(m.impressions)&&m.impressions>=0;
}
export function verifiedSocialWindowAck({obligation,post,evaluation,snapshots=[],toleranceHours=6}={}){
  if(!obligation||!post||!evaluation||!Array.isArray(snapshots))return null;
  const tenant=String(obligation.tenant_id||''),postId=String(obligation.post_id||'');
  const window=Number(obligation.window_hours);
  if(!['canonical','bedrijfsgeheugen'].includes(tenant)||
    !SOCIAL_WINDOW_HANDOFF_TYPES.includes(obligation.type)||
    (obligation.type===OBSERVED_WINDOW_HANDOFF&&obligation.obligation_id!==`social-snapshot:${postId}:${window}`)||
    obligation.status!=='OPEN'||![24,48,72].includes(window)||
    post.tenant_id!==tenant||post.post_id!==postId||
    !String(post.external_post_id||'')||
    evaluation.tenant_id!==tenant||evaluation.post_id!==postId||
    Number(evaluation.window_hours)!==window||
    evaluation.evaluation_id!==`evaluation:${postId}:${window}`)return null;
  const published=millis(post.published_at),evaluated=millis(evaluation.observed_at);
  if(published===null||evaluated===null||evaluated<published)return null;
  const measured=fields.some(k=>valid(evaluation.metric_vector?.[k]));
  if(!measured)return null;
  const checked=snapshots.filter(s=>
    s?.tenant_id===tenant&&s?.post_id===postId&&
    isSourceQualifiedSocialSnapshot(s,post.external_post_id)&&
    typeof s.source_event_id==='string'&&
    s.source_event_id.includes(String(post.external_post_id))&&
    typeof s.source==='string'&&s.source.length>0&&
    millis(s.observed_at)!==null&&
    Math.abs(millis(s.observed_at)-evaluated)<=5000&&
    Math.abs((millis(s.observed_at)-published)/3600000-window)<=toleranceHours&&
    fields.some(k=>valid(read(s.metrics,k))&&valid(evaluation.metric_vector?.[k]))&&
    fields.every(k=>!valid(read(s.metrics,k))||
      !valid(evaluation.metric_vector?.[k])||
      Number(read(s.metrics,k))===Number(evaluation.metric_vector[k]))
  );
  if(!checked.length)return null;
  checked.sort((a,b)=>a.source_event_id.localeCompare(b.source_event_id));
  const s=checked[0];
  return Object.freeze({
    contract:'ORIGINAL_SOCIAL_WINDOW_EVIDENCE_ACK_V1',
    status:'MEASUREMENT_VERIFIED',
    post_id:postId,window_hours:window,
    evaluation_id:evaluation.evaluation_id,
    source_event_id:s.source_event_id,
    source:s.source,data_quality:s.data_quality,observed_at:s.observed_at,
    measurement_scope:isReactionsOnlyPersonalSnapshot(s,post.external_post_id)?REACTIONS_ONLY_SCOPE:null,
    no_causal_uplift_claim:true,no_social_republish:true,no_unverified_metrics:true
  });
}

/** Register a measured window that never entered the original handoff queue. */
export function pendingObservedWindowHandoff({post,evaluation,snapshots=[]}={}){
  if(!post||!evaluation)return null;
  const {tenant_id,post_id}=post;
  const window_hours=Number(evaluation.window_hours);
  const obligation={
    tenant_id,post_id,window_hours,
    obligation_id:`social-snapshot:${post_id}:${window_hours}`,
    owner:'POWERHOUSE_SOCIAL_LEARNING',
    type:OBSERVED_WINDOW_HANDOFF,status:'OPEN'
  };
  if(!verifiedSocialWindowAck({obligation,post,evaluation,snapshots}))return null;
  return {...obligation,
    due_at:new Date(Date.parse(post.published_at)+window_hours*36e5).toISOString(),
    payload:{evaluation_id:evaluation.evaluation_id}
  };
}

/** A comparison observation is evidence only if it is the same authorized
 * tenant/post/provider identity, observed at the actual source time inside
 * the unchanged +/-6h measurement window. Invalid/partial observations
 * must never inflate a cohort, effect size or confidence. */
export function selectQualifiedSocialCohortSnapshot({post,snapshots=[],windowHours,toleranceHours=6}={}){
  const tenant=String(post?.tenant_id||''),postId=String(post?.post_id||'');
  const externalId=String(post?.external_post_id||'');
  const published=millis(post?.published_at);
  const window=Number(windowHours),tolerance=Number(toleranceHours);
  if(!['canonical','bedrijfsgeheugen'].includes(tenant)||!postId||!externalId||
    published===null||![24,48,72].includes(window)||!Number.isFinite(tolerance)||
    tolerance<0||tolerance>6||!Array.isArray(snapshots))return null;
  let best=null,bestDelta=Infinity;
  for(const s of snapshots){
    if(s?.tenant_id!==tenant||s?.post_id!==postId||
      !isSourceQualifiedSocialSnapshot(s,externalId)||
      typeof s.source!=='string'||!s.source.trim()||
      typeof s.source_event_id!=='string'||
      !s.source_event_id.includes(':'+externalId+':'))continue;
    const observed=millis(s.observed_at);
    if(observed===null||observed<published)continue;
    const delta=Math.abs((observed-published)/3600000-window);
    if(delta<=tolerance&&delta<bestDelta){best=s;bestDelta=delta;}
  }
  return best;
}
