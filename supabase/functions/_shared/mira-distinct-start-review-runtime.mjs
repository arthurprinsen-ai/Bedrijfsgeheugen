// Existing authenticated media verifier only. No new scheduler or publisher.
// One review reservation is made before any paid vision request; an unresolved
// reservation is not retried automatically. Original final media gate stays held.
import {resolveMiraFrozenWinner} from './mira-frozen-winner-contract.mjs';
import {MIRA_MASTER_REFERENCE_URL,MIRA_MASTER_REFERENCE_ID} from './mira-canonical-face.mjs';
import {requestMiraVision} from './mira-openai-vision.mjs';
import {DISTINCT_START_CONTRACT,reviewScope,createInventory,exactPriorExtraction,createVisualRequest,assessCreativeVerdict,proofIdentity,existingReviewMatches,sha256,textHash,MAX_IMAGE_BYTES} from './mira-distinct-start-review.mjs';
const HOLD={may_spend:false,may_claim:false,may_publish:false,proof_verified:false,final_media_proven:false,provider_history_readback_proven:false,approved_for_generation:false};
const fail=(error,status=422)=>({status,body:{ok:false,error,...HOLD}});
const FRAME_EXTRACTOR='https://www.bedrijfsgeheugen.nl/.netlify/functions/instagram-video-frames';
const txt=x=>String(x??'').trim();
async function checked(result,code){
 const r=await result;if(r.error)throw new Error(code);return r.data;
}
async function readScope(db,date,input){
 const [ob,job,winner,lineage]=await Promise.all([
  checked(db.from('content_publication_obligations').select('*').eq('tenant_id','canonical').eq('publication_date',date).eq('channel','instagram').maybeSingle(),'MIRA_OBLIGATION_READ_FAILED'),
  checked(db.from('powerhouse_instagram_media_jobs_v1').select('*').eq('tenant_id','canonical').eq('publication_date',date).eq('channel','instagram').maybeSingle(),'MIRA_JOB_READ_FAILED'),
  checked(db.from('powerhouse_instagram_daily_winners_v1').select('run_date,recommendation_id').eq('run_date',date).maybeSingle(),'MIRA_WINNER_READ_FAILED'),
  checked(db.from('powerhouse_mira_problem_lineage_v1').select('run_date,winner_recommendation_id,state,source_evidence').eq('run_date',date).maybeSingle(),'MIRA_SOURCE_READ_FAILED')
 ]);
 if(!winner?.recommendation_id)return null;
 const recommendation=await checked(db.from('powerhouse_content_recommendations').select('recommendation_id,status,evidence').eq('recommendation_id',winner.recommendation_id).maybeSingle(),'MIRA_RECOMMENDATION_READ_FAILED');
 const resolved=resolveMiraFrozenWinner(date,{winner,lineage,recommendation,job});
 const scope=reviewScope({date,resolved,job,ob,plan:input.motionPlan,mediaUrl:input.mediaUrl});
 return scope.ok?{scope,job,ob}:null;
}
async function readInventory(db,scope){
 const dates=scope.source.prior_story_comparison_dates;
 const p0=await checked(db.from('content_publication_obligations').select('publication_date,status,external_id,canonical_url,live_proven_at,evidence').eq('tenant_id','canonical').eq('channel','instagram').in('publication_date',dates),'MIRA_PRIOR_PUBLICATION_READ_FAILED');
 const publications=(p0||[]).map(p=>({...p,final_media_sha256:p.evidence?.final_media_sha256,
  provider_truth_verified:p.evidence?.provider_truth_verified,evidence_provider_post_id:p.evidence?.provider_post_id,
  proof_fingerprint:p.evidence?.proof_fingerprint,media_url:p.evidence?.media_url,
  intended_scene:p.evidence?.mira_entrepreneur_scene,republish_forbidden:p.evidence?.republish_forbidden}));
 if(publications.length!==3||publications.some(p=>!p.proof_fingerprint))throw new Error('MIRA_PRIOR_PUBLICATION_INVENTORY_INCOMPLETE');
 const proofs=await checked(db.from('powerhouse_media_proof_evidence_v1').select('publication_date,fingerprint,provider_status,provider_post_id,identity_gate_result,exact_media_retrievable,exact_media_sha256,media_url,proof_lineage').eq('channel','instagram').eq('provider','openart').in('fingerprint',publications.map(p=>p.proof_fingerprint)),'MIRA_PRIOR_PROOF_READ_FAILED');
 const inventory=createInventory(scope,publications,proofs);
 if(inventory.state!=='ORIGINAL_COMPARISON_INVENTORY_READY_NOT_REVIEWED')throw new Error(inventory.reason||'MIRA_PRIOR_INVENTORY_INVALID');
 const jobs=await checked(db.from('powerhouse_instagram_media_jobs_v1').select('publication_date,asset_manifest,proof_manifest').eq('tenant_id','canonical').eq('channel','instagram').in('publication_date',dates),'MIRA_PRIOR_JOB_READ_FAILED');
 for(const item of inventory.inventory){
   const rows=(jobs||[]).filter(j=>j.publication_date===item.publication_date&&j.proof_manifest?.final_media_sha256===item.expected_sha256);
   const duration=Number(rows[0]?.asset_manifest?.duration);
   if(rows.length!==1||!Number.isFinite(duration)||duration<=0||duration>60)throw new Error('MIRA_PRIOR_DURATION_UNPROVEN');
   item.duration=duration;
 }
 return inventory;
}
async function fetchImage(url,fetchImpl,dimensions,toBase64){
 const r=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!r.ok||Number(r.headers.get('content-length')||0)>MAX_IMAGE_BYTES)throw new Error('MIRA_CREATIVE_IMAGE_FETCH_FAILED');
 const mime=txt(r.headers.get('content-type')).split(';')[0].toLowerCase();
 if(!['image/jpeg','image/png'].includes(mime))throw new Error('MIRA_CREATIVE_IMAGE_FORMAT_UNSUPPORTED');
 const reader=r.body?.getReader();
 if(!reader)throw new Error('MIRA_CREATIVE_IMAGE_BYTES_REQUIRED');
 const chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;
  if(total>MAX_IMAGE_BYTES){await reader.cancel();throw new Error('MIRA_CREATIVE_IMAGE_TOO_LARGE');}chunks.push(value);}}
 finally{reader.releaseLock();}
 if(!total)throw new Error('MIRA_CREATIVE_IMAGE_BYTES_REQUIRED');
 let bytes=new Uint8Array(total),offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 const size=dimensions(bytes,mime);
 if(!size)throw new Error('MIRA_CREATIVE_IMAGE_DIMENSIONS_UNREADABLE');
 return {mime,data:toBase64(bytes),size,hash:await sha256(bytes)};
}
export async function independentCreativeStartReview({db,token,date,input,dimensions,toBase64,fetchImpl=fetch,vision=requestMiraVision}){
 // Only the original authenticated verifier may call this entrypoint.
 if(!db||!token||!date||input?.provider!=='openart'||input?.imageBase64||input?.mediaType!=='image')
  return fail('MIRA_CREATIVE_START_NATIVE_INPUT_REQUIRED');
 let claim=null;
 try{
  const fresh=await readScope(db,date,input);
  if(!fresh)return fail('MIRA_CREATIVE_REVIEW_SCOPE_REQUIRED');
  const {scope,job}=fresh;
  const jobEpoch=job.updated_at;
  const inventory=await readInventory(db,scope);
  const [candidate,master]=await Promise.all([fetchImage(scope.mediaUrl,fetchImpl,dimensions,toBase64),fetchImage(MIRA_MASTER_REFERENCE_URL,fetchImpl,dimensions,toBase64)]);
  if(candidate.size.width!==1296||candidate.size.height!==2304||master.mime!=='image/jpeg'||candidate.hash===master.hash)
   return fail('MIRA_CREATIVE_START_FORMAT_OR_MASTER_INVALID');
  // Model and key are governed exactly as the existing independent media verifier.
  const gov=await checked(db.from('brain_ai_governance_registry').select('model_id,provider,approved,lifecycle_status').eq('tenant_id','canonical').eq('use_case_id','supabase-powerhouse-instagram-media-verifier-v1').maybeSingle(),'MIRA_CREATIVE_MODEL_GOVERNANCE_UNAVAILABLE');
  if(!gov?.approved||gov.lifecycle_status!=='ACTIVE'||gov.provider!=='OpenAI'||!gov.model_id)return fail('MIRA_CREATIVE_MODEL_GOVERNANCE_UNAVAILABLE',503);
  const planHash=await textHash(scope.motion),priorHash=await textHash(JSON.stringify(inventory.inventory));
  const lineage={contract:DISTINCT_START_CONTRACT,review_state:'REVIEW_PENDING_ORIGINAL_OWNER',reference_candidate_only:true,
   source_hash:scope.source.source_hash,winner_recommendation_id:scope.source.winner_recommendation_id,
   canonical_problem_id:scope.source.canonical_problem_id,source_scene:scope.source.exact_source_scene,job_id:job.id,
   image_sha256:candidate.hash,candidate_media_url:scope.mediaUrl,motion_plan_sha256:planHash,prior_inventory_sha256:priorHash,
   canonical_reference_id:MIRA_MASTER_REFERENCE_ID,master_reference_sha256:master.hash,
   media_type:'creative_start_candidate',exact_final_media_proven:false,...HOLD};
  // Fingerprint is unique per exact candidate and day, not caller's motion plan.
  // Never rerun a pending/failed ambiguous provider request because response was lost.
  const key=proofIdentity(date,candidate.hash);
  let existing=await checked(db.from('powerhouse_media_proof_evidence_v1').select('fingerprint,provider_status,exact_media_sha256,proof_lineage').eq('fingerprint',key.fingerprint).maybeSingle(),'MIRA_CREATIVE_RECEIPT_READ_FAILED');
  if(existing){
   const same=existingReviewMatches(existing,lineage);
   const pending=same&&existing.provider_status==='creative_start_review_pending';
   return {status:!same?409:pending?202:200,body:{ok:same&&!pending,state:same?existing.proof_lineage.review_state:'MIRA_CREATIVE_EXISTING_RECEIPT_MISMATCH',receipt_fingerprint:key.fingerprint,already_reserved:true,...HOLD}};
  }
  const created=new Date().toISOString();
  const reserved=await db.from('powerhouse_media_proof_evidence_v1').insert({...key,publication_date:date,channel:'instagram',provider:'openart',provider_external_url:null,media_url:scope.mediaUrl,provider_status:'creative_start_review_pending',canonical_copy:null,exact_copy_verified:false,exact_media_retrievable:true,exact_media_sha256:candidate.hash,exact_media_verified_at:created,identity_contract:DISTINCT_START_CONTRACT,identity_gate_result:'UNPROVEN',proof_lineage:lineage,failure_reason:null,updated_at:created}).select('fingerprint').maybeSingle();
  if(reserved.error||reserved.data?.fingerprint!==key.fingerprint)return fail('MIRA_CREATIVE_REVIEW_RESERVATION_NOT_ACQUIRED',409);
  claim=key.fingerprint;
  // Independent, bounded extraction of exactly three original videos. No retry.
  // Hash actual extracted MP4 and the three original frames; never substitute
  // another fetch, claimed caption or current filename. Parallel extraction
  // reduces wall-clock latency without multiplying the number of requests.
  const priorFrames=await Promise.all(inventory.inventory.map(async item=>{
    const res=await fetchImpl(FRAME_EXTRACTOR,{method:'POST',headers:{'content-type':'application/json','x-powerhouse-token':token},
      body:JSON.stringify({mediaUrl:item.media_url,duration:item.duration}),signal:AbortSignal.timeout(30000)});
    if(!res.ok)throw new Error('MIRA_PRIOR_FRAME_EXTRACT_UNAVAILABLE');
    return exactPriorExtraction(item,await res.json(),master.hash);
  }));
  const apiKey=txt(await checked(db.rpc('bg_geheim',{p_naam:'OPENAI_API_KEY'}),'MIRA_CREATIVE_AI_KEY_UNAVAILABLE'));
  if(!apiKey)throw new Error('MIRA_CREATIVE_AI_KEY_UNAVAILABLE');
  const v=await vision({apiKey,model:gov.model_id,...createVisualRequest({scope,inventory,candidate,master,priorFrames})});
  const assessed=assessCreativeVerdict(v);
  // No outcome becomes current if original source or job changed mid-review.
  const after=await readScope(db,date,input);
  if(!after||after.scope.source.source_hash!==scope.source.source_hash||after.scope.jobId!==scope.jobId||
     after.job.updated_at!==jobEpoch)throw new Error('MIRA_CREATIVE_SOURCE_CHANGED_DURING_REVIEW');
  const afterPrior=await readInventory(db,after.scope);
  if(await textHash(JSON.stringify(afterPrior.inventory))!==priorHash)throw new Error('MIRA_PRIOR_INVENTORY_CHANGED_DURING_REVIEW');
  const status=assessed.accepted_for_staging_only?'creative_start_review_verified':'creative_start_review_rejected';
  const reviewProof={...lineage,...assessed,model_id:gov.model_id,observed_verdict:v,
   independent_prior_exact_frames_verified:true,prior_media_sha256:inventory.inventory.map(i=>i.expected_sha256),
   native_source_scene_and_motion_review:true,reviewed_at:new Date().toISOString(),...HOLD};
  const saved=await db.from('powerhouse_media_proof_evidence_v1').update({provider_status:status,proof_lineage:reviewProof,
   failure_reason:assessed.accepted_for_staging_only?null:'MIRA_DISTINCT_CREATIVE_REVIEW_REJECTED',updated_at:reviewProof.reviewed_at}).eq('fingerprint',claim).eq('provider_status','creative_start_review_pending').select('fingerprint').maybeSingle();
  if(saved.error||saved.data?.fingerprint!==claim)return fail('MIRA_CREATIVE_REVIEW_RECEIPT_NOT_COMMITTED',503);
  return {status:200,body:{ok:true,receipt_fingerprint:claim,...assessed,...HOLD}};
 }catch(e){
  // No automatic repeat. Do not label failed transport as content rejection.
  return {status:503,body:{ok:false,error:txt(e?.message||e).slice(0,200),receipt_fingerprint:claim,original_owner_must_reconcile:!!claim,...HOLD}};
 }
}
