// Original provider metrics -> original publication obligation handoff.
// Pure identity/source/maturity check: never publishes, guesses missing metrics,
// or creates experiment/learning outcomes.
import {linkedInCompanyMeasurementFormat} from './linkedin-editorial-strategy.mjs';
import {publicCopyOnlyPublishedAt,PUBLIC_COPY_ONLY_SCOPE} from './linkedin-personal-public-copy-proof.mjs';
const clean=v=>String(v??'').trim();
const millis=v=>Date.parse(clean(v));
const validNumber=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const URN=/^urn:li:(?:share|ugcPost):[0-9]+$/;
const IG_MEDIA_ID=/^[0-9]{10,25}$/;
// A personal post with an attachment stays PUBLISHED; its public copy proof only allows measuring.
const copyOnlyTime=ob=>publicCopyOnlyPublishedAt(ob);
export const originalMeasurementPublishedAt=ob=>ob?.status==='LIVE_PROVEN'?ob.published_at:copyOnlyTime(ob);
const measurable=ob=>ob?.status==='LIVE_PROVEN'||copyOnlyTime(ob)!==null;
function accept(ob,post,snapshot,now){
 const copyOnly=copyOnlyTime(ob)!==null;
 const ref=clean(ob?.external_id),nowMs=millis(now),published=millis(originalMeasurementPublishedAt(ob)),
  live=millis(copyOnly?ob.evidence.public_copy_only_proof.checked_at:ob?.live_proven_at),postPublished=millis(post?.published_at),seen=millis(snapshot?.observed_at);
 if(ob?.tenant_id!=='canonical'||!measurable(ob)||
    !['linkedin_personal','linkedin_company','instagram'].includes(ob.channel)||
    !(ob.channel==='instagram'?IG_MEDIA_ID.test(ref):URN.test(ref))||!Number.isFinite(nowMs)||!Number.isFinite(published)||
    !Number.isFinite(live)||!Number.isFinite(postPublished)||!Number.isFinite(seen)||
    Math.abs(postPublished-published)>300_000||
    seen<published+86_400_000||seen>nowMs+300_000||
    published>nowMs||live>nowMs||live<published-300_000||
    post?.external_post_id!==ref||
    !(ob.channel==='instagram'?['instagram_business','instagram_company'].includes(post?.channel_kind):post?.channel_kind===ob.channel)||
    !clean(post?.post_id)||snapshot?.post_id!==post?.post_id||
    snapshot?.tenant_id!==post?.tenant_id||
    !clean(snapshot?.source_event_id))return null;
 const isPersonal=ob.channel==='linkedin_personal';
 const isInstagram=ob.channel==='instagram';
 if(post?.tenant_id!==(isPersonal?'canonical':'bedrijfsgeheugen'))return null;
 const m=snapshot?.metrics||{};
 let observed={};
 if(isInstagram){
   // Original #177 source from exact Meta-owned provider media, never a Buffer
   // aggregate or unlinked asset; views/reach missing are UNKNOWN, not zero.
   if(post?.platform!=='instagram'||snapshot?.source!=='composio-instagram'
      ||snapshot?.data_quality!=='OBSERVED'
      ||!clean(snapshot.source_event_id).startsWith('composio:instagram:'+ref+':')
      ||snapshot?.post_id!==post?.post_id||
      !validNumber(m.views)&&!validNumber(m.reach))return null;
   for(const field of ['views','reach','likes','comments','saved','shares'])
     if(validNumber(m[field]))observed[field]=m[field];
 } else if(isPersonal){
   if(snapshot?.source!=='composio-linkedin'||
      snapshot?.data_quality!=='OBSERVED_PARTIAL_SCOPE'||
      !clean(snapshot.source_event_id).startsWith('composio:linkedin:'+ref+':')||
      m.metric_scope!=='reactions_only'||m.views_unavailable!==true||
      !validNumber(m.reactions))return null;
   observed={reactions:m.reactions};
 }else{
   if(snapshot?.source!=='windsor-linkedin-company'||
      snapshot?.data_quality!=='PROVIDER_OBSERVED_LINKED'||
      !clean(snapshot.source_event_id).startsWith('windsor:linkedin-company:'+ref+':')||
      m.scope!=='company_post_analytics'||
      m.independent_proof!=='EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT'||
      m.provider_post_urn!==ref||
      m.provider_organization_urn!=='urn:li:organization:18234216'||
      !validNumber(m.impressions))return null;
   observed={impressions:m.impressions};
   for(const field of ['likes','comments','clicks','video_views'])
     if(validNumber(m[field]))observed[field]=m[field];
 }
 return {contract:'POWERHOUSE_ORIGINAL_PUBLICATION_METRIC_HANDOFF_V1',
   source_event_id:clean(snapshot.source_event_id),post_id:post.post_id,
   provider_post_id:ref,observed_at:new Date(seen).toISOString(),
   source:snapshot.source,data_quality:snapshot.data_quality,
   measurement_scope:isInstagram?'owned_instagram_media_insights':isPersonal?'reactions_only':'company_post_analytics',
   ...(!isInstagram&&!isPersonal?linkedInCompanyMeasurementFormat(ob):{}),
   ...(copyOnly?{publication_proof_scope:PUBLIC_COPY_ONLY_SCOPE,attachment_verified:false,
     account_id:clean(ob.evidence.author_urn)||null,account_url:ob.evidence.public_copy_only_proof.public_author_url}:{}),
   observed_metrics:observed,post_age_hours:Math.round((seen-published)/360000)/10,
   impression_source_available:!isPersonal&&!isInstagram,reach_source_available:isInstagram&&validNumber(m.reach),
   views_source_available:isInstagram&&validNumber(m.views),provider_post_verified:true,
   enough_for_commercial_or_causal_learning:false,blog_or_instagram_inferred:false,
   actual_sales_attributed:false,customer_leads_inferred:false,
   learning_application_verified:false};
}
export function reconcileOriginalPublicationMeasurement(ob,post,snapshot,now){
 const proof=accept(ob,post,snapshot,now);
 if(!proof)return null;
 const old=ob?.metrics?.original_provider_metric_handoff;
 if(old?.source_event_id===proof.source_event_id){
   const format=linkedInCompanyMeasurementFormat(ob);
   if(old.linkedin_publication_format||!format.linkedin_publication_format
     ||old.provider_post_id!==proof.provider_post_id||old.post_id!==proof.post_id
     ||old.observed_at!==proof.observed_at)return null;
   return {measured_at:ob.measured_at||old.observed_at,
     metrics:{...(ob.metrics||{}),original_provider_metric_handoff:{...old,...format}},
     status:ob.status,learned_at:ob.learned_at??null};
 }
 const oldTime=millis(old?.observed_at);
 if(Number.isFinite(oldTime)&&millis(proof.observed_at)<=oldTime)return null; // no stale overwrite
 return {
   measured_at:ob.measured_at||proof.observed_at,
   metrics:{...(ob.metrics||{}),original_provider_metric_handoff:proof},
   status:ob.status, // never claim learn/experiment on a metrics receipt
   learned_at:ob.learned_at??null
 };
}
export function identifyOriginalPublicationHandoff(ob,posts,snapshots,now){
 if(!measurable(ob)||!ob?.external_id)return {reason:'ORIGINAL_NOT_LIVE_PROVEN'};
 const expectedTenant=ob.channel==='linkedin_personal'?'canonical':'bedrijfsgeheugen';
 const exact=(posts||[]).filter(p=>p.tenant_id===expectedTenant&&
  (ob.channel==='instagram'?['instagram_business','instagram_company'].includes(p.channel_kind):p.channel_kind===ob.channel)
  &&p.external_post_id===ob.external_id);
 if(exact.length!==1)return {reason:exact.length?'AMBIGUOUS_POST_IDENTITY':'OWNED_POST_MISSING'};
 const s=(snapshots||[]).filter(s=>s.tenant_id===expectedTenant&&s.post_id===exact[0].post_id)
   .sort((a,b)=>millis(b.observed_at)-millis(a.observed_at));
 for(const candidate of s){
   const proof=accept(ob,exact[0],candidate,now);
   if(!proof)continue;
   const patch=reconcileOriginalPublicationMeasurement(ob,exact[0],candidate,now);
   if(patch)return {reason:'VERIFIED_MATURED_PROVIDER_METRIC',patch,source_event_id:candidate.source_event_id};
   if(ob?.metrics?.original_provider_metric_handoff?.source_event_id===proof.source_event_id)
     return {reason:'ALREADY_RECONCILED'};
 }
 return {reason:'PROVIDER_METRIC_MISSING_OR_NOT_MATURED'};
}
