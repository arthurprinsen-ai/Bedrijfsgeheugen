// Original verifier comparison input must come from database queries, never
// producer request JSON. This constructs a media retrieval checklist, not proof.
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const yes=x=>x===true||x==='true';
function exactDate(x){
 if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;
 const d=new Date(x+'T00:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===x;
}
const unique=a=>new Set(a).size===a.length;
const safeUrl=(s,host,path)=>{try{
 const u=new URL(s);
 return u.protocol==='https:'&&u.hostname===host&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&path.test(u.pathname);
}catch{return false}};
export function selectPriorStoryInventory(source,publications,proofs){
 const held={state:'COMPARISON_SOURCE_NOT_PROVEN',may_spend:false,may_claim:false,may_publish:false,proof_verified:false,comparison_pixels_verified:false,inventory:[]};
 if(!source||!exactDate(source.publication_date)||!sha(source.source_hash)||
    !/^PH-P\d{3}$/.test(source.canonical_problem_id||'')||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(source.winner_recommendation_id||'')||
    !source.exact_source_scene?.trim()||!Array.isArray(publications)||!Array.isArray(proofs))return {...held,reason:'FROZEN_SOURCE_MISSING'};
 const dates=[3,2,1].map(n=>new Date(Date.parse(source.publication_date+'T00:00:00Z')-86400000*n).toISOString().slice(0,10));
 const inventory=[];
 for(const date of dates){
   const rows=publications.filter(x=>x.publication_date===date);
   if(rows.length!==1)return {...held,reason:'CANONICAL_PUBLICATION_COUNT',date};
   const p=rows[0];
   if(p.status!=='LIVE_PROVEN'||!yes(p.provider_truth_verified)||!yes(p.republish_forbidden)||
     !p.live_proven_at||!Number.isFinite(Date.parse(p.live_proven_at))||
     !/^\d+$/.test(p.external_id||'')||p.external_id!==p.evidence_provider_post_id||
     !safeUrl(p.canonical_url,'www.instagram.com',/^\/reel\/[A-Za-z0-9_-]+\/$/)||
     !sha(p.final_media_sha256)||!p.intended_scene?.trim()||
     p.proof_fingerprint!==`instagram-router-proof:${date}:${p.final_media_sha256}`||
     !safeUrl(p.media_url,'cdn.openart.ai',/^\/openart-ai\/production\/[\w/.-]+\.mp4$/))
     return {...held,reason:'CANONICAL_PUBLICATION_LINEAGE_INVALID',date};
   const rows2=proofs.filter(x=>x.publication_date===date&&x.fingerprint===p.proof_fingerprint);
   if(rows2.length!==1)return {...held,reason:'EXACT_MEDIA_PROOF_COUNT',date};
   const r=rows2[0];
   const frames=r.proof_lineage?.instagram_visual?.frame_evidence;
   if(r.proof_lineage?.media_type!=='reel'||!Array.isArray(frames)||frames.length!==3||!['start','middle','end'].every(p=>frames.filter(f=>f.position===p&&sha(f.sha256)&&f.verified===true).length===1))return {...held,reason:'ORIGINAL_FRAME_LINEAGE_INVALID',date};
   if(r.provider_status!=='prepublish_verified'||r.identity_gate_result!=='PASS'||
      r.exact_media_retrievable!==true||r.provider_post_id!==`preflight:${p.final_media_sha256.slice(0,24)}`||
      r.exact_media_sha256!==p.final_media_sha256||r.media_url!==p.media_url)
     return {...held,reason:'EXACT_MEDIA_LINEAGE_INVALID',date};
   inventory.push({publication_date:date,provider_post_id:p.external_id,publication_url:p.canonical_url,media_url:r.media_url,expected_sha256:r.exact_media_sha256,proof_fingerprint:r.fingerprint,intended_scene_not_pixel_proof:p.intended_scene,expected_frames:frames.map(f=>({position:f.position,sha256:f.sha256,seconds:f.seconds,master_reference_sha256:f.master_reference_sha256})),requires_fresh_byte_hash:true,requires_independent_visual_story_comparison:true});
 }
 if(!unique(inventory.map(x=>x.provider_post_id))||!unique(inventory.map(x=>x.expected_sha256))||!unique(inventory.map(x=>x.media_url)))return {...held,reason:'DUPLICATE_PRIOR_MEDIA_OR_PUBLICATION'};
 return {...held,state:'ORIGINAL_COMPARISON_INVENTORY_READY_NOT_REVIEWED',
    source_hash:source.source_hash,winner_recommendation_id:source.winner_recommendation_id,canonical_problem_id:source.canonical_problem_id,exact_source_scene:source.exact_source_scene,inventory};
}
