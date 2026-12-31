// Existing publisher audit: an Instagram post that Meta confirms again, by exact media ID,
// owner, day and permalink, moves from PUBLISHED to LIVE_PROVEN so its metrics can be linked.
// Pure checks only: no provider create, no scheduler, no claim about reach, effect or learning.
const text=value=>String(value??'').trim();
export const INSTAGRAM_LIVE_PROOF_BATCH=2;
export const INSTAGRAM_LIVE_PROOF_LOOKBACK_DAYS=14;
export const INSTAGRAM_LIVE_PROOF_CONTRACT='instagram-second-provider-readback-live-proof-v1';
const PERMALINK=/^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel)\/[A-Za-z0-9_-]+\/?$/;
const amsterdamDay=date=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);

export function instagramLiveProofCandidate(row){
 if(row?.channel!=='instagram'||row?.status!=='PUBLISHED')return {eligible:false,reason:'NOT_A_PUBLISHED_INSTAGRAM_OBLIGATION'};
 const ref=text(row.external_id);
 if(!/^\d{14,20}$/.test(ref))return {eligible:false,reason:'META_MEDIA_ID_REQUIRED'};
 const ev=row.evidence||{};
 if(ev.provider_truth_verified!==true||text(ev.provider_post_id)!==ref)
   return {eligible:false,reason:'ORIGINAL_PROVIDER_READBACK_REQUIRED'};
 return {eligible:true,ref};
}
export function instagramLiveProof(row,providerData,{expectedUsername='',now=new Date()}={}){
 const target=instagramLiveProofCandidate(row);
 if(!target.eligible)return {verified:false,reason:target.reason};
 const data=providerData?.data||providerData||{};
 if(text(data.id||data.ig_media_id||data.media_id)!==target.ref)return {verified:false,reason:'EXACT_PROVIDER_ID_MISMATCH'};
 if(!text(expectedUsername)||text(data.username).toLowerCase()!==text(expectedUsername).toLowerCase())
   return {verified:false,reason:'PROVIDER_OWNER_UNVERIFIED'};
 const permalink=text(data.permalink);
 if(!PERMALINK.test(permalink))return {verified:false,reason:'PROVIDER_PERMALINK_UNVERIFIED'};
 const published=new Date(text(data.timestamp).replace(/([+-]\d{2})(\d{2})$/,'$1:$2'));
 if(!Number.isFinite(published.getTime()))return {verified:false,reason:'PROVIDER_TIMESTAMP_UNVERIFIED'};
 if(amsterdamDay(published)!==text(row.publication_date))return {verified:false,reason:'PROVIDER_PUBLICATION_DAY_MISMATCH'};
 return {verified:true,reason:'EXACT_PROVIDER_ID_OWNER_DAY_PERMALINK_PROVEN',ref:target.ref,permalink,evidence:{
  live_proof_contract:INSTAGRAM_LIVE_PROOF_CONTRACT,live_proof_source:'INSTAGRAM_GET_IG_MEDIA',
  live_proof_checked_at:now.toISOString(),provider_published_at:published.toISOString(),
  permalink,provider_truth_verified:true,republish_forbidden:true,
  live_proof_scope:'PUBLICATION_ONLY_NOT_REACH_EFFECT_OR_LEARNING'}};
}
