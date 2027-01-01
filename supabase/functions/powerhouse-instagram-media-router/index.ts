import { createClient } from 'npm:@supabase/supabase-js@2';
import {buildMiraStartPosePrompt,checkMiraStartPosePrompt,miraCreativeHoldRequired,buildMiraDistinctCreativeHandoff} from '../_shared/mira-start-pose-brief.mjs';
import {MIRA_MASTER_REFERENCE_ID,MIRA_MASTER_REFERENCE_URL,MIRA_FACE_CONSISTENCY_POLICY,MIRA_ALLOWED_REFERENCE_VIDEO_MODES,validMiraGenerationReference,miraFaceProofValid} from '../_shared/mira-canonical-face.mjs';
import {MIRA_ENTREPRENEUR_CAPTION_CONTRACT} from '../_shared/mira-entrepreneur-caption.mjs';
import {resolveMiraFrozenWinner as resolveMiraFrozenWinner_raw,MIRA_SOURCE_LED_CAPTION_CONTRACT,sourceLedAutoVerifyCandidate as sourceLedAutoVerifyCandidate_raw,sourceLedRecoverableProofRetry as sourceLedRecoverableProofRetry_raw,eligibleSourceLedMediaReplacement,eligibleFrozenLibraryMediaGeneration,eligibleInitialFrozenLibraryMediaGeneration} from '../_shared/mira-frozen-winner-contract.mjs';
const sourceLedRecoverableProofRetry:(...args:any[])=>any=sourceLedRecoverableProofRetry_raw;
const sourceLedAutoVerifyCandidate:(...args:any[])=>any=sourceLedAutoVerifyCandidate_raw;
const resolveMiraFrozenWinner:(...args:any[])=>any=resolveMiraFrozenWinner_raw;
import {planMiraPreventiveRecovery,assessMiraProviderBeforeSpend} from '../_shared/mira-preventive-quality-recovery.mjs';
import {MIRA_APPROVED_DERIVED_INPUT,validatePinnedMiraDerivedInput} from '../_shared/mira-approved-derived-video-input.mjs';
import {writeMediaPreflight,retainMediaProofFailure,recordMediaProofRejection,checkHistoricalMiraHistoryRejection,reconcileHistoricalRejectedGeneratingJob,noPublishDecisionHeld} from './preflight-write.mjs';
import {unchangedMediaPreflightAttempts} from '../_shared/daily-social-recovery-invariants.mjs';
import {assessMiraOriginalGenerationReceipt,MIRA_ORIGINAL_GENERATION_RECEIPT_CONTRACT} from './pin-generation-history.mjs';
import {assessMiraFrameVerifierResult} from './frame-verifier-result.mjs';
import {RECOVERY,frameHash,eligibleRecoveryFrame,signRecoveryFrame,verifyRecoveryFrame} from './exact-recovery-frame-transfer.mjs';
import {planMiraExactVideoVerificationResume,MIRA_EXACT_VERIFICATION_RESUME,recordMiraExactVerificationFailure} from './exact-video-verification-resume.mjs';

const clean=(v:unknown)=>String(v??'').trim();
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
declare const EdgeRuntime:{waitUntil(promise:Promise<unknown>):void};
const FRAME_EXTRACTOR='https://www.bedrijfsgeheugen.nl/.netlify/functions/instagram-video-frames';
async function digest(bytes:Uint8Array){const h=await crypto.subtle.digest('SHA-256',bytes as any);return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');}
async function hashRemote(url:string,max=120*1024*1024){const r=await fetch(url,{redirect:'follow'});if(!r.ok)throw new Error('MEDIA_FETCH_FAILED');const bytes=new Uint8Array(await r.arrayBuffer());if(!bytes.length||bytes.length>max)throw new Error('MEDIA_SIZE_INVALID');return{sha256:await digest(bytes),contentType:clean(r.headers.get('content-type')).split(';')[0].toLowerCase()};}
function inferType(...v:any[]){const s=v.map(clean).join(' ').toLowerCase();if(s.includes('carousel'))return'carousel';if(s.includes('reel'))return'reel';if(s.includes('video'))return'video';return'image';}
async function invoke(base:string,token:string,name:string,payload:any){const r=await fetch(`${base}/functions/v1/${name}`,{method:'POST',headers:{'content-type':'application/json','x-powerhouse-token':token},body:JSON.stringify(payload)});return{http:r.status,body:await r.json().catch(()=>({}))};}

async function observeSourceAutoProofFailure(db:any,runDate:string,historyId:string,code:string){
 const occurrence='mira:auto-proof:'+runDate+':'+historyId+':'+code;
 const payloadSha256=await digest(new TextEncoder().encode(occurrence));
 try{
  const {error}=await db.rpc('brain_observe_failure',{
   p_occurrence_id:occurrence,
   p_fingerprint:'powerhouse|instagram-mira|source-led-auto-proof-failed|20261023-v1',
   p_payload_sha256:payloadSha256,
   p_evidence:{source:'powerhouse-instagram-media-router',
    publication_date:runDate,openart_history_id:historyId,
    exact_rejected_code:code,media_approval:false,instagram_live_proven:false,
    publishing_authority:'original-only',
    regression_ref:'tests/brain-mira-frozen-winner-source-lineage-20261023.test.mjs'}
  });
  if(error)console.error('MIRA_AUTO_PROOF_BRAIN_OBSERVATION_FAILED',error.code);
 }catch(error){console.error('MIRA_AUTO_PROOF_BRAIN_OBSERVATION_UNAVAILABLE',clean(error).slice(0,100));}
}

Deno.serve(async req=>{
 const frameRead=req.method==='GET';
 if(!frameRead&&req.method!=='POST')return json({ok:false,error:'POST_ONLY'},405);
 const base=Deno.env.get('SUPABASE_URL')||'',key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
 if(!base||!key)return json({ok:false,error:'CONFIG'},500);
 const db=createClient(base,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const token=clean((await db.rpc('bg_geheim',{p_naam:'powerhouse_daily_scheduler_token'})).data);
 let input:any={};
 if(frameRead){
  const u=new URL(req.url),position=clean(u.searchParams.get('frame')),expires=Number(u.searchParams.get('expires')),signature=clean(u.searchParams.get('sig'));
  if(u.searchParams.size!==3||!await verifyRecoveryFrame(token,position,expires,signature))return json({ok:false,error:'UNAUTHORIZED'},401);
  input={action:'read_recovery_frame',runDate:RECOVERY.date,postType:'reel',position};
 }else{
  if(!token||req.headers.get('x-powerhouse-token')!==token)return json({ok:false,error:'UNAUTHORIZED'},401);
  try{input=await req.json()}catch{}
  if(input.action==='read_recovery_frame')return json({ok:false,error:'GET_CAPABILITY_REQUIRED'},405);
 }
 const runDate=clean(input.runDate||input.publicationDate)||today(),action=clean(input.action)||'preflight';
 const [{data:ob},{data:art},{data:rec},{data:ints},{data:job},{data:winner},{data:lineage}]=await Promise.all([
  db.from('content_publication_obligations').select('*').eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel','instagram').maybeSingle(),
  db.from('powerhouse_content_artifacts').select('*').eq('run_date',runDate).eq('channel','instagram_company').maybeSingle(),
  db.from('powerhouse_content_recommendations').select('*').eq('run_date',runDate).in('target_channel',['instagram','instagram_company']).order('priority',{ascending:false}).limit(1).maybeSingle(),
  db.from('bg_integrations').select('integration,status').in('integration',['openart','openart_mcp','placid']),
  db.from('powerhouse_instagram_media_jobs_v1').select('*').eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel','instagram').maybeSingle(),
  db.from('powerhouse_instagram_daily_winners_v1').select('run_date,recommendation_id').eq('run_date',runDate).maybeSingle(),
  db.from('powerhouse_mira_problem_lineage_v1').select('run_date,winner_recommendation_id,state,source_evidence').eq('run_date',runDate).maybeSingle()
 ]);
 const postType=inferType(input.postType,job?.post_type,ob?.evidence?.post_type,ob?.evidence?.media_type,art?.generation_evidence?.daily_winner_format,art?.generation_evidence?.post_type,art?.generation_evidence?.media_type,art?.generation_evidence?.format,rec?.evidence?.format,rec?.recommendation_type);
 if(!['image','reel'].includes(postType))return json({ok:false,error:'INSTAGRAM_MIRA_VISUAL_OR_REEL_ONLY',postType},422);
 const {data:policy}=await db.rpc('powerhouse_instagram_provider_policy_v1',{p_post_type:postType});
 const active=new Set((ints||[]).filter((x:any)=>['actief','active','connected','ready'].includes(clean(x.status).toLowerCase())).map((x:any)=>clean(x.integration).toLowerCase()));
 const ready=(p:string)=>p==='openart'?(active.has('openart')||active.has('openart_mcp')):active.has(p);
 const historical=!!clean(ob?.external_id);
 if(action==='review_creative_start'&&(historical||ob?.live_proven_at||job?.republish_forbidden===true))return json({ok:false,error:'MIRA_CREATIVE_REVIEW_HISTORICAL_LOCK',may_spend:false,may_claim:false,may_publish:false},422);
 if((frameRead||action==='issue_recovery_frame')&&(historical||ob?.live_proven_at||job?.republish_forbidden!==false||job?.status!=='WAITING_PROOF'||runDate!==today()))return json({ok:false,error:'RECOVERY_FRAME_SCOPE_REQUIRED'},422);

 if(historical&&(ob?.status==='BLOCKED'||ob?.evidence?.republish_forbidden===true)){
  const sameReplacement=job?.status==='REPLACEMENT_REQUIRED'&&clean(job?.replacement_of_external_id)===clean(ob.external_id);
  const row={tenant_id:'canonical',publication_date:runDate,channel:'instagram',post_type:postType,status:'REPLACEMENT_REQUIRED',required_provider:policy?.required_provider||null,
   asset_manifest:job?.asset_manifest||{},proof_manifest:job?.proof_manifest||{},replacement_of_external_id:ob.external_id,republish_forbidden:true,
   provider_connection_state:'REPLACEMENT_DELETE_AUTHORITY_UNAVAILABLE',attempts:sameReplacement?(job?.attempts||0):(job?.attempts||0)+1,last_error:'SENT_UNPROVEN_REPLACEMENT_REQUIRED',
   next_action:'Never duplicate. Controlled replacement requires delete/replace authority plus a new provider-routed proven asset.',updated_at:new Date().toISOString()};
  await db.from('powerhouse_instagram_media_jobs_v1').upsert(row,{onConflict:'tenant_id,publication_date,channel'});
  return json({ok:true,ready:false,runDate,postType,status:row.status,republish_forbidden:true,external_id:ob.external_id});
 }

 // Frozen winner is authoritative. An external privacy story cannot be
 // relabelled as a date-modulo PH-P problem simply to pass the media gate.
 const {data:winnerRecommendation,error:winnerError}=winner?.recommendation_id
  ? await db.from('powerhouse_content_recommendations').select('recommendation_id,status,evidence').eq('recommendation_id',winner.recommendation_id).maybeSingle()
  : {data:null,error:null};
 if(winnerError)return json({ok:false,error:'INSTAGRAM_WINNER_SOURCE_READ_FAILED'},503);
 const winnerContract:any=resolveMiraFrozenWinner(runDate,{winner,lineage,recommendation:winnerRecommendation,job});
 if(!winnerContract.ok){
  if(action==='submit_asset')return json({ok:false,error:winnerContract.code,runDate,winner_recommendation_id:winnerContract.winner_recommendation_id},422);
  return json({ok:true,ready:false,runDate,postType,status:'WAITING_WINNER_MAPPING',last_error:winnerContract.code,winner_recommendation_id:winnerContract.winner_recommendation_id,
   next_action:'Preserve frozen source winner; approve matching scene/caption route before authenticated exact-media proof. No provider create.'});
 }
 const sourceLed=winnerContract.kind==='approved_source_led';
 const miraBusinessProblem=winnerContract.problem||null;
 const expectedScene=sourceLed?winnerContract.scene:miraBusinessProblem.scene;
 const expectedProblemId=sourceLed?null:miraBusinessProblem.id;
 // Route a pre-existing, source-bound candidate to the original independent
 // verifier under the same scheduler authentication. No provider generation,
 // job claim, publication or hold removal occurs in this operation.
 if(action==='review_creative_start'){
   if(postType!=='reel'||!miraCreativeHoldRequired(runDate,winnerContract)||
      !clean(input.mediaUrl)||!clean(input.motionPlan))return json({ok:false,error:'MIRA_CREATIVE_REVIEW_SOURCE_REQUIRED',may_spend:false,may_claim:false,may_publish:false},422);
   const v=await invoke(base,token,'powerhouse-instagram-media-verifier',{
     publicationDate:runDate,provider:'openart',mediaType:'image',verificationRole:'creative_start_candidate',
     mediaUrl:clean(input.mediaUrl),motionPlan:clean(input.motionPlan),writeObligation:false
   });
   return json({...v.body,may_spend:false,may_claim:false,may_publish:false,proof_verified:false,final_media_proven:false},v.http);
 }


 // Original, exact same-day input-only frame recovery. A temporary capability
 // exposes only one verified JPEG, never the scheduler credential or a post.
 if(action==='issue_recovery_frame'||action==='read_recovery_frame'){
  const position=clean(input.position),hash=frameHash(position);
  if(!hash||runDate!==RECOVERY.date||postType!=='reel')return json({ok:false,error:'RECOVERY_FRAME_SCOPE_REQUIRED'},422);
  const proofResult=await db.from('powerhouse_media_proof_evidence_v1').select('fingerprint,publication_date,provider,provider_status,exact_media_sha256,proof_lineage').eq('fingerprint','instagram-vision-proof:'+runDate+':'+hash).maybeSingle();
  if(proofResult.error)return json({ok:false,error:'RECOVERY_FRAME_PROOF_UNAVAILABLE'},503);
  if(!eligibleRecoveryFrame({runDate,localDate:today(),job,ob,winner,lineage,resolved:winnerContract,position,proof:proofResult.data}))return json({ok:false,error:'RECOVERY_FRAME_PROOF_REQUIRED'},422);
  if(action==='issue_recovery_frame'){
   const expires=Math.floor(Date.now()/1000)+300;
   const sig=await signRecoveryFrame(token,position,expires);
   const url=new URL(base+'/functions/v1/powerhouse-instagram-media-router');
   url.searchParams.set('frame',position);url.searchParams.set('expires',String(expires));url.searchParams.set('sig',sig);
   return json({ok:true,reference_candidate_only:true,approved_for_publish:false,authorized_to_spend:false,frame_sha256:hash,expires_at:new Date(expires*1000).toISOString(),url:url.toString(),source_history:RECOVERY.history});
  }
  const fx=await fetch(FRAME_EXTRACTOR,{method:'POST',headers:{'content-type':'application/json','x-powerhouse-token':token},body:JSON.stringify({mediaUrl:RECOVERY.url,duration:8})});
  const body=await fx.json().catch(()=>({}));
  if(!fx.ok||body?.ok!==true||body.native_dimensions_verified!==true||body.native_width!==1080||body.native_height!==1920||!Array.isArray(body.frames))return json({ok:false,error:'RECOVERY_FRAME_EXTRACT_UNAVAILABLE'},503);
  const selected=body.frames.find((x:any)=>x.position===position&&x.mediaType==='image/jpeg');
  if(!selected||typeof selected.imageBase64!=='string'||selected.imageBase64.length>2000000)return json({ok:false,error:'RECOVERY_FRAME_BYTES_INVALID'},422);
  let bytes:Uint8Array;try{bytes=Uint8Array.from(atob(selected.imageBase64),c=>c.charCodeAt(0))}catch{return json({ok:false,error:'RECOVERY_FRAME_BYTES_INVALID'},422)}
  if(await digest(bytes)!==hash)return json({ok:false,error:'RECOVERY_FRAME_HASH_MISMATCH'},422);
  return new Response(bytes as any,{status:200,headers:{'content-type':'image/jpeg','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
 }


 // Persist the actual provider-created async history immediately after the
 // ORIGINAL atomic job claim and OpenArt submission. Previous task runs could
 // lose this receipt, leaving a CLAIMED job with no resumable provider ID.
 // This does not invoke OpenArt, create another worker or approve a Reel.
 if(action==='pin_generation'){
  const receipt=assessMiraOriginalGenerationReceipt({
    runDate,localDate:today(),job,ob,winner,lineage,resolved:winnerContract,
    input,postType
  });
  if(!receipt.ok)return json({...receipt,ready:false,runDate},422);
  if(receipt.idempotent)return json({ok:true,ready:false,state:'GENERATING',
    idempotent:true,runDate,job_id:receipt.job_id,
    openart_history_id:receipt.history_id,
    approved_for_publish:false,actual_media_verified:false,
    next_action:receipt.next_action},200);
  const updatedAt=new Date().toISOString();
  const newManifest={...(job?.asset_manifest||{}),
    openart_history_id:receipt.history_id,
    openart_project_id:clean(input.openart_project_id),
    openart_reference_id:MIRA_MASTER_REFERENCE_ID,
    openart_reference_url:MIRA_MASTER_REFERENCE_URL,
    generation_mode:clean(input.mode),
    openart_model:clean(input.model),
    openart_quoted_credits:receipt.quoted_credits,
    original_async_generation_contract:MIRA_ORIGINAL_GENERATION_RECEIPT_CONTRACT,
    original_async_generation_receipt_at:updatedAt,
    provider_generation_status:'PENDING',
    exact_final_media_proven:false
  };
  const write=await db.from('powerhouse_instagram_media_jobs_v1')
   .update({status:'GENERATING',asset_manifest:newManifest,
     next_action:'Resume this exact OpenArt history via authenticated original producer. On completion submit real video to original independent verifier; never request duplicate generation.',
     updated_at:updatedAt})
   .eq('id',job.id).eq('tenant_id','canonical').eq('publication_date',runDate)
   .eq('status','CLAIMED').eq('attempts',Number(job.attempts)).eq('updated_at',job.updated_at)
   .is('last_error',null).eq('republish_forbidden',false)
   .select('id').maybeSingle();
  if(write.error)return json({ok:false,error:'ORIGINAL_OPENART_RECEIPT_CAS_WRITE_FAILED',
    code:clean(write.error.code),ready:false},503);
  if(!write.data)return json({ok:false,error:'ORIGINAL_GENERATION_CAS_CONFLICT_REREAD',
    ready:false,next_action:'Reread canonical media job and exact provider history; never regenerate or republish.'},409);
  return json({ok:true,ready:false,state:'GENERATING',runDate,job_id:job.id,
    openart_history_id:receipt.history_id,original_owner:receipt.claimed_by,
    approved_for_publish:false,actual_media_verified:false,
    next_action:receipt.next_action},200);
 }

 // The original producer may still be marked GENERATING after its OpenArt
 // history was independently rejected. Recover from immutable ONE BRAIN once,
 // without buying/rechecking rejected bytes or creating a second publisher.
 if(action==='preflight'&&['GENERATING','WAITING_ASSET','WAITING_PROVIDER_CONNECTION'].includes(clean(job?.status))&&!historical){
   const restored=await reconcileHistoricalRejectedGeneratingJob(db,{job,ob});
   if(restored.kind==='rejected')
     return json({ok:true,ready:false,runDate,postType,status:'WAITING_PROOF',
       last_error:restored.code,history:restored.historyId,
       next_action:'Original producer must make one new approved candidate under the existing budget. No duplicate or lowered quality gate.'});
   if(['unavailable','failed','partial'].includes(restored.kind))
     return json({ok:false,error:'MIRA_REJECTED_HISTORY_RECOVERY_INCOMPLETE',detail:restored.kind},503);
   if(restored.kind==='stale')return json({ok:true,ready:false,status:'STATE_CHANGED_RETRY',runDate},409);
 }

 // The same original verifier wrote this exact SHA and master-face evidence.
 // Read-only; never trusts an unverified derivative supplied in caller JSON.
 async function checkDerivedProducerInput(derived:any){
   const {data,error}=await db.from('powerhouse_media_proof_evidence_v1')
     .select('fingerprint,provider_status,identity_gate_result,exact_media_sha256,media_url,proof_lineage')
     .eq('fingerprint',MIRA_APPROVED_DERIVED_INPUT.proof_fingerprint).maybeSingle();
   if(error)return {ok:false,error:'MIRA_DERIVED_INPUT_PROOF_READBACK_UNAVAILABLE'};
   return validatePinnedMiraDerivedInput({
     runDate,sourceId:winnerContract.winner_recommendation_id,
     masterId:clean(job?.asset_manifest?.openart_reference_id),
     projectId:clean(job?.asset_manifest?.openart_project_id),derived,evidence:data
   });
 }

 // PRE-SPEND only: never create media, spend credits, change frozen winner or
 // touch a post. This must be called by the ORIGINAL Mira producer before any
 // OpenArt generate_video request. Reject the observed Wan 2.7 config even
 // though OpenArt calls it '1080p': its real output was NOT native 9:16.
 if(action==='generation_preflight')return await handleGenerationPreflight();
 if(action==='claim_generation')return await handleGenerationPreflight();
 async function handleGenerationPreflight(){
   if(miraCreativeHoldRequired(runDate,winnerContract)){
     const creativeHandoff=buildMiraDistinctCreativeHandoff(runDate,winnerContract);
     return json({ok:false,ready:false,error:'MIRA_DISTINCT_CREATIVE_PROOF_REQUIRED',creative_handoff:creativeHandoff,next_action:creativeHandoff.next_action||'Existing exact frozen source and independent distinct creative review required.'},422);
   }
   // A quality-rejected PH-P library winner may request a format preflight
   // ONLY when the frozen source, problem, exact scene, original rejected
   // provider history, budget and unique unsent claim all match.
   const frozenLibraryRecovery=eligibleFrozenLibraryMediaGeneration({
     resolved:winnerContract,job,ob,input,postType
   });
   const initialFrozenLibrary=eligibleInitialFrozenLibraryMediaGeneration({
     resolved:winnerContract,job,ob,input,postType
   });
   if(postType!=='reel'||(!sourceLed&&!frozenLibraryRecovery&&!initialFrozenLibrary)||
      clean(ob?.external_id)||ob?.live_proven_at||
      clean(ob?.status)==='LIVE_PROVEN')
     return json({ok:false,error:'MIRA_FROZEN_REEL_PRODUCER_AUTHORITY_REQUIRED'},422);
   const config=assessMiraProviderBeforeSpend({
     model:input.model,mode:input.mode,params:input.params,
     // Library winner rows predate the stored reference-id column. The exact
     // immutable original master is pinned in source; caller cannot override it.
     masterReferenceId:frozenLibraryRecovery?MIRA_MASTER_REFERENCE_ID:initialFrozenLibrary?MIRA_MASTER_REFERENCE_ID:clean(job?.asset_manifest?.openart_reference_id)
   });
   // A supplied prompt that contradicts the fixed start frame is a known, paid failure.
   const posePrompt=clean(input.prompt)?checkMiraStartPosePrompt(input.prompt):null;
   if(posePrompt&&!posePrompt.ok)
     return json({ok:false,error:'MIRA_PROMPT_CONTRADICTS_START_FRAME',ready:false,violations:posePrompt.violations,
       producer_prompt:buildMiraStartPosePrompt(Number(job?.attempts||0)+1)},422);
   const derivedInput=input.derivedReference
     ?await checkDerivedProducerInput(input.derivedReference):null;
   const eligible=config.ok&&(derivedInput===null||derivedInput.ok===true);
   // Same authenticated original router, exact job-scoped atomic claim.
   // No provider side effect occurs here. A lost claim response must be
   // reconciled by the original producer, never interpreted as spend authority.
   if(action==='claim_generation'){
     const quote=Number(input.quoted_credits);
     const worker='powerhouse-daily-publisher-openart-original';
     // One second attempt per day: only a quality-rejected first video of the same
     // frozen library winner (attempts===1); combined spend stays <= 500 credits.
     const retryClaim=frozenLibraryRecovery&&Number(job?.attempts)===1&&
       Number(job?.asset_manifest?.openart_quoted_credits)>0&&
       Number(job.asset_manifest.openart_quoted_credits)+quote<=500&&
       job?.asset_manifest?.retry_generation_used!==true;
     if(!eligible||(!initialFrozenLibrary&&!retryClaim)||runDate!==today()||
       clean(input.job_id)!==clean(job?.id)||clean(input.worker)!==worker||
       clean(input.openart_project_id)!=='rUF5anXD47gVokckYjf9'||
       clean(input.openart_reference_id)!==MIRA_MASTER_REFERENCE_ID||
       clean(input.openart_reference_url)!==MIRA_MASTER_REFERENCE_URL||
       !ready('openart')||clean(config.code)!=='PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY'||
       !Number.isFinite(quote)||quote<=0||quote>640||
       clean(ob?.status)!=='BLOCKED'||
       (clean(ob?.last_error)!=='MEDIA_ASSET_REQUIRED'&&
        !(retryClaim&&/^(?:VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH|MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED|MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH):/.test(clean(ob?.last_error))))||
       ob?.evidence?.veto?.active===true||ob?.evidence?.mira_source_veto_active===true||
       clean(lineage?.state)!=='WINNER_FROZEN')
       return json({ok:false,error:'ORIGINAL_EXACT_CLAIM_PREFLIGHT_REQUIRED',ready:false},422);
     const claimed=retryClaim
       ?await db.rpc('powerhouse_claim_instagram_media_job_retry_v1',{
         p_worker:worker,p_now:new Date().toISOString(),p_job_id:job.id,p_quote:Math.round(quote)})
       :await db.rpc('powerhouse_claim_instagram_media_job_v1',{
         p_worker:worker,p_now:new Date().toISOString(),p_job_id:job.id
       });
     if(claimed.error)return json({ok:false,error:'ORIGINAL_EXACT_CLAIM_RPC_FAILED',ready:false},503);
     if(claimed.data?.state!=='CLAIMED'||clean(claimed.data?.job_id)!==clean(job.id)||
        clean(claimed.data?.publication_date)!==runDate)
       return json({ok:false,error:'ORIGINAL_EXACT_CLAIM_NOT_ACQUIRED',ready:false,
         next_action:'Reread same job and provider history; never generate without new exclusive claim.'},409);
     return json({ok:true,state:'CLAIMED',runDate,job_id:job.id,worker,
       source_recommendation_id:winnerContract.winner_recommendation_id,
       quoted_credits:quote,approved_for_publish:false,actual_media_verified:false,
       next_action:'Original connected OpenArt producer only: submit one candidate and immediately pin its real history.'});
   }
   return json({ok:eligible,runDate,postType,source_recommendation_id:winnerContract.winner_recommendation_id,
     original_master_id:clean(job?.asset_manifest?.openart_reference_id),
     provider_generation_preflight:config,producer_prompt:buildMiraStartPosePrompt(Number(job?.attempts||0)+1),derived_reference_proof:derivedInput,
     next_action:derivedInput?.ok
       ?'Provider input verified by independent original-master face proof; still require cost budget, actual OpenArt input readback, native MP4 and real three-frame/temporal/Meta checks.'
       :'Only an original-master-anchored, proven provider format is eligible; do not spend on unsupported derived source inputs.',
     note:'A passing output-config or derived-input check is NOT final visual proof, a Meta post or permission for unlimited OpenArt spending.'
   },eligible?200:422);
 }

 if(action==='submit_asset'){
  if(miraCreativeHoldRequired(runDate,winnerContract))
    return json({ok:false,error:'MIRA_DISTINCT_CREATIVE_PROOF_REQUIRED',creative_handoff:buildMiraDistinctCreativeHandoff(runDate,winnerContract)},422);
  const provider=clean(input.provider).toLowerCase(),manifest=input.assetManifest||{},allowed=Array.isArray(policy?.allowed_providers)?policy.allowed_providers:[];
  const originalProducerRejectedHandoff=job?.status==='GENERATING'
    &&clean(manifest.openart_history_id)===clean(job?.asset_manifest?.openart_history_id)
    &&clean(manifest.openart_project_id)===clean(job?.asset_manifest?.openart_project_id)
    &&!!clean(manifest.openart_history_id);
  // A real identity rejection permits a DIFFERENT source-matched candidate to
  // enter the exact same independent verifier. It never approves that candidate.
  // Editorial winner, source hash, frozen scene and master identity remain fixed.
  const replacementEligible=sourceLed&&eligibleSourceLedMediaReplacement({
   resolved:winnerContract,job,ob,manifest
  });
  const storyMatches=clean(manifest.scene)===expectedScene
   &&(!winnerContract.winner_recommendation_id||clean(manifest.recommendation_id)===winnerContract.winner_recommendation_id)
   &&(sourceLed
     ? (!clean(manifest.canonical_problem_id) && (
       (clean(manifest.asset_url||manifest.assetUrl)===winnerContract.asset_url
        &&clean(manifest.openart_history_id)===winnerContract.openart_history_id)
       ||replacementEligible))
     : clean(manifest.canonical_problem_id)===expectedProblemId);
  if(!storyMatches)return json({ok:false,error:'MIRA_MEDIA_MUST_MATCH_FROZEN_WINNER_SCENE_AND_EXACT_ASSET',
   expected_problem_id:expectedProblemId,winner_recommendation_id:winnerContract.winner_recommendation_id},422);
  if(!validMiraGenerationReference(manifest))return json({ok:false,error:'MIRA_CANONICAL_REFERENCE_VIDEO_REQUIRED',allowed_generation_modes:MIRA_ALLOWED_REFERENCE_VIDEO_MODES,master_reference_id:MIRA_MASTER_REFERENCE_ID,master_reference_url:MIRA_MASTER_REFERENCE_URL},422);
  // Optional derived generation INPUT is supplementary and never redefines
  // the canonical reference ID. No candidate may skip this DB-backed proof.
  const derivedInput=manifest.derived_reference
    ?await checkDerivedProducerInput(manifest.derived_reference):null;
  if(derivedInput!==null&&!derivedInput.ok)
    return json({ok:false,error:derivedInput.error||'MIRA_DERIVED_GENERATION_SOURCE_UNVERIFIED'},422);
  if(!allowed.includes(provider))return json({ok:false,error:'MEDIA_PROVIDER_NOT_ALLOWED',provider,postType},422);
  if(policy?.required_provider&&provider!==policy.required_provider)return json({ok:false,error:'MEDIA_PROVIDER_REQUIRED',required:policy.required_provider},422);

  // No known rejected history may be re-submitted, even if it is not the most
  // recent failure. Check durable Brain occurrences before downloading the MP4
  // or charging vision/temporal AI. Unknown Brain state fails closed.
  if(postType==='reel'){
    const historyProof=await checkHistoricalMiraHistoryRejection(db,manifest.openart_history_id);
    if(historyProof.kind==='invalid')return json({ok:false,error:'MIRA_OPENART_HISTORY_REQUIRED_FOR_DEDUPE'},422);
    if(historyProof.kind==='unavailable')return json({ok:false,error:'MIRA_REJECTED_HISTORY_READBACK_UNAVAILABLE'},503);
    if(historyProof.kind==='rejected')return json({
      ok:false,error:'MIRA_OPENART_HISTORY_PREVIOUSLY_REJECTED',
      openart_history_id:historyProof.historyId,
      proof:'CANONICAL_BRAIN_REJECTED_HISTORY',
      next_action:'No repeated AI verification or publication of previously rejected provider bytes. Only a genuinely new source-locked, budget-approved candidate may be examined.'
    },422);
  }
  let proof:any={};

  if(postType==='image'){
   if(provider!=='openart')return json({ok:false,error:'OPENART_REQUIRED_FOR_MIRA_VISUAL'},422);
   const u=clean(manifest.asset_url||manifest.assetUrl);if(!u)return json({ok:false,error:'ASSET_URL_REQUIRED'},422);
   const v=await invoke(base,token,'powerhouse-instagram-media-verifier',{publicationDate:runDate,mediaUrl:u,provider,mediaType:'image',writeObligation:false});
   if(!v.body?.pass||!miraFaceProofValid(v.body?.visual||{},'image'))return json({ok:false,error:'MIRA_CANONICAL_FACE_COMPARISON_REQUIRED',detail:v.body},422);
   proof={exact_final_media_proven:true,identity_gate_result:'PASS',mira_gate_result:'PASS',media_type:'image',media_provider:provider,media_url:u,final_media_sha256:v.body.sha256,instagram_visual:v.body.visual};
  } else if(postType==='reel'){
   if(provider!=='openart')return json({ok:false,error:'OPENART_REQUIRED_FOR_VIDEO'},422);
   const u=clean(manifest.asset_url||manifest.assetUrl);if(!u)return json({ok:false,error:'VIDEO_ASSET_URL_REQUIRED'},422);
   const final=await hashRemote(u);if(final.contentType!=='video/mp4')return json({ok:false,error:'VIDEO_MP4_REQUIRED'},422);
   // Exact native MP4 stream check is upstream of EVERY AI vision call.
   // Even if a caller supplied frames, ignore them: frames must come directly
   // from the original hashed MP4, never a padded JPEG or asserted manifest.
   const duration=Number(manifest.duration||job?.asset_manifest?.duration||0);
   const fx=await fetch(FRAME_EXTRACTOR,{method:'POST',headers:{'content-type':'application/json','x-powerhouse-token':token},body:JSON.stringify({mediaUrl:u,duration})});
   const fb=await fx.json().catch(()=>({}));
   if(fx.status===422&&fb?.error==='MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH'&&fb?.native_dimensions_verified===true){
     const diagnostic=await recordMediaProofRejection(db,{
       job,ob,code:'MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH',position:'native',
       historyId:manifest.openart_history_id,width:fb.actual_width,height:fb.actual_height,
       allowGeneratingExactHistory:originalProducerRejectedHandoff,assetUrl:u
     });
     if(diagnostic.kind==='failed'||diagnostic.kind==='partial')console.error('MIRA_NATIVE_DIMENSION_DIAGNOSTIC_FAILED',diagnostic.code);
     return json({ok:false,error:'MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH',
       actual_width:fb.actual_width,actual_height:fb.actual_height,
       required_width:1080,required_height:1920,detail:fb},422);
   }
   if(!fx.ok||fb?.ok!==true||fb?.native_dimensions_verified!==true||
      Number(fb.native_width)!==1080||Number(fb.native_height)!==1920||
      !Array.isArray(fb.frames)||!['start','middle','end'].every(p=>fb.frames.some((f:any)=>f.position===p&&clean(f.imageBase64))))
     return json({ok:false,error:'VIDEO_NATIVE_FRAME_PROOF_UNAVAILABLE',detail:fb},422);
   const frames=fb.frames;
   const fps:any[]=[];
   for(const f of frames){
     const payload:any={publicationDate:runDate,provider:'openart',mediaType:'image',verificationRole:'video_frame',writeObligation:false};
     const frameUrl=clean(f.asset_url||f.assetUrl),frameBase64=clean(f.imageBase64);
     if(frameUrl)payload.mediaUrl=frameUrl;
     else {payload.imageBase64=frameBase64;payload.mediaMime=clean(f.mediaType||'image/jpeg');}
     const fv=await invoke(base,token,'powerhouse-instagram-media-verifier',payload);
     const verdict=assessMiraFrameVerifierResult(fv);
     // An actual HTTP 429/5xx or empty verifier result means NO face comparison
     // took place. Keep this exact paid OpenArt history, never mark its image
     // rejected, never publish and never buy a replacement on this basis.
     if(verdict.kind==='PROVIDER_UNAVAILABLE')
       return json({ok:false,error:'MIRA_FRAME_VISION_PROVIDER_UNAVAILABLE',
         position:f.position,verifier_http:verdict.http_status,
         next_action:'Retain original OpenArt history and retry genuine frame verification via same original owner after provider recovery.'},503);
     if(verdict.kind==='UNVERIFIED')
       return json({ok:false,error:'MIRA_FRAME_IDENTITY_VERDICT_UNAVAILABLE',
         position:f.position,next_action:'Keep exact media and request independently measured frame identity, not an inferred mismatch.'},503);
     if(verdict.kind==='OTHER_VISUAL_REJECTED')
       return json({ok:false,error:'MIRA_FRAME_VISUAL_QUALITY_GATE_REJECTED',
         position:f.position,next_action:'Inspect an actual measured visual-quality verdict; do not fabricate a face mismatch.'},422);
     if(verdict.kind==='MEASURED_FACE_REJECTED'){
       const diagnostic=await recordMediaProofRejection(db,{job,ob,
         code:'VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH',position:f.position,
         historyId:manifest.openart_history_id,confidence:verdict.confidence,
         allowGeneratingExactHistory:originalProducerRejectedHandoff,assetUrl:u});
       if(diagnostic.kind==='failed'||diagnostic.kind==='partial')
         console.error('MIRA_REJECTION_DIAGNOSTIC_WRITE_FAILED',diagnostic.code);
       return json({ok:false,error:'VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH',
         position:f.position,measured_confidence:verdict.confidence},422);
     }
     fps.push({position:f.position,seconds:Number(f.seconds||0),...fv.body.visual,sha256:fv.body.sha256});
   }
   const contextFrames=Array.isArray(fb.context_frames)?fb.context_frames:[];
   const temporalCheck=await invoke(base,token,'powerhouse-instagram-temporal-verifier',{publicationDate:runDate,videoSha256:final.sha256,frames,contextFrames,cutMeasurement:fb.cut_measurement??null});
   if(!temporalCheck.body?.pass){
     // A transport error is not a measured temporal quality failure.
     // Preserve genuine rejected candidate history under the existing Brain.
     const verdict=temporalCheck.body?.temporal_proof||{};
     if(temporalCheck.http===200&&temporalCheck.body?.ok===true
        &&verdict.verified===false
        &&Number.isFinite(Number(verdict.confidence))){
       const diagnostic=await recordMediaProofRejection(db,{
         job,ob,code:'MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED',position:'temporal',
         historyId:manifest.openart_history_id,confidence:verdict.confidence,
         allowGeneratingExactHistory:originalProducerRejectedHandoff,assetUrl:u
       });
       if(diagnostic.kind==='failed'||diagnostic.kind==='partial')
         console.error('MIRA_TEMPORAL_REJECTION_DIAGNOSTIC_FAILED',diagnostic.code);
     }
     return json({ok:false,error:'MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED',detail:temporalCheck.body},422);
   }
   const temporal=temporalCheck.body.temporal_proof||{};
   const temporalRefs=Array.isArray(temporal.evidence_refs)?temporal.evidence_refs.map(clean).filter(Boolean):[];
   if(!['start','middle','end'].every(position=>fps.some(frame=>frame.position===position&&miraFaceProofValid(frame,'image'))))return json({ok:false,error:'MIRA_FACE_DRIFT_ACROSS_REEL_FRAMES'},422);
   const sourceFace=fps.find(frame=>frame.position==='start');
   const visual={canonical_reference_id:MIRA_MASTER_REFERENCE_ID,canonical_reference_url:MIRA_MASTER_REFERENCE_URL,master_reference_sha256:sourceFace.master_reference_sha256,face_identity_match:fps.every(frame=>frame.face_identity_match===true),face_identity_confidence:Math.min(...fps.map(frame=>Number(frame.face_identity_confidence)||0)),identity_comparison_method:'two_image_vision',verified:true,semantic_verified:true,mira_present:true,identity_class:'mira_daily_life',evidence_method:'vision',placeholder_detected:false,visual_complete:true,daily_life_scene:true,mira_central_subject:fps.every(x=>x.mira_central_subject===true),text_dominant:fps.some(x=>x.text_dominant===true),brand_template_dominant:fps.some(x=>x.brand_template_dominant===true),confidence:Math.min(...fps.map(x=>Number(x.confidence)||0)),format_verified:true,width:1080,height:1920,asset_url:u,evidence_refs:[...fps.flatMap(x=>x.evidence_refs||[]),...temporalRefs],frame_evidence:fps,temporal_proof:{...temporal,contract:'mira-continuous-human-video-v1',verified:true}};
   proof={exact_final_media_proven:true,mira_gate_passed:true,identity_gate_result:'PASS',mira_gate_result:'PASS',media_type:postType,media_provider:'openart',media_url:u,final_media_sha256:final.sha256,instagram_visual:visual,temporal_proof:{...temporal,contract:'mira-continuous-human-video-v1',verified:true}};
  } else if(postType==='carousel'){
   const slides=Array.isArray(manifest.slides)?manifest.slides:[];if(slides.length<2)return json({ok:false,error:'CAROUSEL_MIN_TWO_SLIDES_REQUIRED'},422);
   const proven:any[]=[];
   for(const slide of slides){
    const kind=clean(slide.kind||'image').toLowerCase(),sp=clean(slide.provider).toLowerCase(),u=clean(slide.asset_url||slide.assetUrl);
    if(!u)return json({ok:false,error:'CAROUSEL_SLIDE_URL_REQUIRED'},422);
    if(kind==='video'&&sp!=='openart')return json({ok:false,error:'CAROUSEL_VIDEO_OPENART_REQUIRED'},422);
    if(kind==='image'&&!['openart','placid'].includes(sp))return json({ok:false,error:'CAROUSEL_IMAGE_PROVIDER_INVALID'},422);
    if(kind==='image'){const v=await invoke(base,token,'powerhouse-instagram-media-verifier',{publicationDate:runDate,mediaUrl:u,provider:sp,mediaType:'image',writeObligation:false});if(!v.body?.pass)return json({ok:false,error:'CAROUSEL_IMAGE_PROOF_FAILED',detail:v.body},422);proven.push({kind,provider:sp,asset_url:u,sha256:v.body.sha256,proof:{identity_gate_result:'PASS',visual:v.body.visual}});}
    else {const fs=Array.isArray(slide.frames)?slide.frames:[];if(!['start','middle','end'].every(p=>fs.some((f:any)=>f.position===p)))return json({ok:false,error:'CAROUSEL_VIDEO_FRAMES_REQUIRED'},422);const vh=await hashRemote(u);if(vh.contentType!=='video/mp4')return json({ok:false,error:'CAROUSEL_VIDEO_MP4_REQUIRED'},422);const fps:any[]=[];for(const f of fs){const v=await invoke(base,token,'powerhouse-instagram-media-verifier',{publicationDate:runDate,mediaUrl:clean(f.asset_url||f.assetUrl),provider:'openart',mediaType:'image',verificationRole:'video_frame',writeObligation:false});if(!v.body?.pass)return json({ok:false,error:'CAROUSEL_VIDEO_FRAME_PROOF_FAILED'},422);fps.push({position:f.position,...v.body.visual,sha256:v.body.sha256});}proven.push({kind:'video',provider:'openart',asset_url:u,sha256:vh.sha256,proof:{identity_gate_result:'PASS',visual:{verified:true,semantic_verified:true,mira_present:true,identity_class:'mira_daily_life',evidence_method:'vision',evidence_refs:fps.flatMap(x=>x.evidence_refs||[]),frame_evidence:fps}}});}
   }
   const mh=await digest(new TextEncoder().encode(JSON.stringify(proven.map(x=>x.sha256))));
   proof={exact_final_media_proven:true,identity_gate_result:'PASS',mira_gate_result:'PASS',media_type:'carousel',media_provider:'mixed',final_media_sha256:mh,carousel_manifest:{slides:proven},instagram_visual:proven[0].proof.visual};
  } else return json({ok:false,error:'POST_TYPE_UNSUPPORTED'},422);

  const proofFingerprint='instagram-router-proof:'+runDate+':'+clean(proof.final_media_sha256);
  const proofRow={
    fingerprint:proofFingerprint,publication_date:runDate,channel:'instagram',provider:clean(proof.media_provider||provider),
    provider_post_id:'preflight:'+clean(proof.final_media_sha256).slice(0,24),provider_external_url:null,
    media_url:clean(proof.media_url)||clean(proof.carousel_manifest?.slides?.[0]?.asset_url)||null,provider_status:'prepublish_verified',
    canonical_copy:null,exact_copy_verified:false,exact_media_retrievable:true,exact_media_sha256:clean(proof.final_media_sha256),
    exact_media_verified_at:new Date().toISOString(),identity_contract:'mira-visible-identity-vision-v1',identity_gate_result:'PASS',
    proof_lineage:{contract:'instagram-media-provider-routing-preproof-v1',media_type:proof.media_type,media_source:proof.media_provider,instagram_visual:proof.instagram_visual,carousel_manifest:proof.carousel_manifest||null,exact_final_media_proven:true},
    failure_reason:null,updated_at:new Date().toISOString()
  };
  const pw=await db.from('powerhouse_media_proof_evidence_v1').upsert(proofRow,{onConflict:'fingerprint'});
  if(pw.error)throw new Error('AGGREGATE_PROOF_WRITE_FAILED');
  if(!miraFaceProofValid(proof.instagram_visual||{},postType))return json({ok:false,error:'MIRA_SAME_FACE_EXACT_MEDIA_GATE_FAILED'},422);
  proof.mira_generation_source={openart_reference_id:MIRA_MASTER_REFERENCE_ID,openart_reference_url:MIRA_MASTER_REFERENCE_URL,generation_mode:clean(manifest.generation_mode),openart_history_id:clean(manifest.openart_history_id)};
  // Distinguish the actual derived provider input from the immutable master
  // identity comparator. This is provenance metadata, not media verification.
  if(postType==='reel'&&derivedInput?.ok){
    proof.mira_derived_generation_input={
      ...(derivedInput as any).accepted_derived_input,
      reference_candidate_fingerprint:MIRA_APPROVED_DERIVED_INPUT.proof_fingerprint,
      original_master_reference_id:MIRA_MASTER_REFERENCE_ID,
      canonical_master_unchanged:true,
      provider_input_readback_required:true
    };
  }
  proof.mira_face_consistency_contract=MIRA_FACE_CONSISTENCY_POLICY;
  proof.proof_fingerprint=proofFingerprint;
  proof.mira_business_problem_id=expectedProblemId;
  proof.mira_winner_recommendation_id=winnerContract.winner_recommendation_id;
  proof.mira_source_hash=winnerContract.source_hash||null;
  proof.mira_source_led=sourceLed;
  proof.mira_entrepreneur_scene=expectedScene;
  proof.mira_caption_contract=sourceLed?MIRA_SOURCE_LED_CAPTION_CONTRACT:MIRA_ENTREPRENEUR_CAPTION_CONTRACT;
  // The database guard requires identity_reference_id on a verified job. The manifest was
  // already refused above unless it is bound to this exact master.
  const row={tenant_id:'canonical',publication_date:runDate,channel:'instagram',post_type:postType,status:'PROOF_VERIFIED',required_provider:policy?.required_provider||null,selected_provider:provider,asset_manifest:{...manifest,identity_reference_id:MIRA_MASTER_REFERENCE_ID},proof_manifest:proof,provider_connection_state:'READY',attempts:(job?.attempts||0)+1,last_error:null,next_action:'Proof verified; canonical orchestrator/publisher may use this exact manifest only.',updated_at:new Date().toISOString()};
  const jw=await db.from('powerhouse_instagram_media_jobs_v1').upsert(row,{onConflict:'tenant_id,publication_date,channel'});if(jw.error)throw new Error('MEDIA_JOB_WRITE_FAILED');
  const evidence={...(ob?.evidence||{}),...proof,instagram_media_proof:proof,provider_routing_policy:policy,media_job_status:'PROOF_VERIFIED'};
  await db.from('content_publication_obligations').update({status:ob?.status==='BLOCKED'?'APPROVED':ob?.status,last_error:null,evidence,next_action:'Exact provider-routed media proof verified; continue canonical orchestration.',updated_at:new Date().toISOString()}).eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel','instagram');
  return json({ok:true,ready:true,runDate,postType,provider,proof});
 }

 const allowed=Array.isArray(policy?.allowed_providers)?policy.allowed_providers:[],readyProviders=allowed.filter((p:string)=>ready(p));

 // A completed ORIGINAL library Reel can be stalled in VERIFYING after
 // vision-provider 429. Use only the existing preflight + original router;
 // CAS the same job, preserve original history and run bounded verification
 // without another paid OpenArt generation or a second publication worker.
 if(action==='preflight'&&!historical&&postType==='reel'
   &&winnerContract.kind==='approved_frozen_library_mapping'
   &&['VERIFYING','WAITING_PROOF'].includes(clean(job?.status))){
   const plan=planMiraExactVideoVerificationResume({
     runDate,localDate:today(),job,ob,resolved:winnerContract,readyProviders,now:Date.now()
   });
   if(plan.kind==='EXHAUSTED')return json({ok:true,ready:false,runDate,
     status:job.status,code:plan.reason,attempts:plan.attempts,
     next_action:'Original producer review required; preserve video and no new generation.'});
   if(plan.kind==='HOLD')return json({ok:true,ready:false,runDate,
     status:job.status,code:plan.reason,due_at:plan.due_at||null,
     next_action:job.next_action||'Preserve exact video for independent verification.'});
   if(plan.kind==='RETRY_EXACT_MEDIA'){
     if(typeof EdgeRuntime==='undefined'||typeof EdgeRuntime.waitUntil!=='function')
       return json({ok:false,error:'MIRA_ORIGINAL_PROOF_RUNTIME_UNAVAILABLE'},503);
     const claimedAt=new Date().toISOString();
     const asset_manifest={...job.asset_manifest,
       vision_resume_contract:MIRA_EXACT_VERIFICATION_RESUME,
       vision_retry_count:plan.attempts,vision_retry_after:plan.retry_after,
       vision_retry_history_id:plan.history_id,vision_retry_started_at:claimedAt};
     const claim=await db.from('powerhouse_instagram_media_jobs_v1')
       .update({status:'WAITING_PROOF',asset_manifest,last_error:null,
         next_action:'Original exact video proof running; no new video or Meta dispatch.',
         updated_at:claimedAt})
       .eq('id',job.id).eq('tenant_id','canonical').eq('publication_date',runDate)
       .eq('status',job.status).eq('attempts',job.attempts)
       .eq('updated_at',job.updated_at).eq('republish_forbidden',false)
       // The validation trigger replaces updated_at. RETURNING is the only
       // valid source for a later async failure-write CAS.
       .select('id,updated_at').maybeSingle();
     if(claim.error)return json({ok:false,error:'MIRA_EXACT_PROOF_CAS_FAILED'},503);
     if(!claim.data)return json({ok:true,ready:false,status:'STATE_CHANGED_RETRY',runDate},409);
     const recordFailure=async(code:string)=>{
       const next_action=code==='MIRA_FRAME_VISION_PROVIDER_UNAVAILABLE'
        ?'Vision provider unavailable. Resume exact original OpenArt history after cooldown '+plan.retry_after+'.'
        :'Independently inspect real media quality verdict; do not auto-buy a replacement or publish.';
       const outcome=await recordMiraExactVerificationFailure({
         db,jobId:job.id,claimUpdatedAt:claim.data.updated_at,
         code,nextAction:next_action
       });
       if(outcome.kind==='WRITE_FAILED')
         console.error('MIRA_EXACT_PROOF_RECOVERY_WRITE_FAILED',outcome.error_code);
       else if(outcome.kind==='INVALID_RECOVERY_RECEIPT')
         console.error('MIRA_EXACT_PROOF_RECOVERY_RECEIPT_INVALID');
       // A concurrent verified/rejected result wins without a stale overwrite.
       // Never invent a second verification or a video from a changed lease.
     };
     const background=invoke(base,token,'powerhouse-instagram-media-router',{
       runDate,action:'submit_asset',postType:'reel',provider:'openart',
       assetManifest:plan.asset_manifest
     }).then(async result=>{
       if(result.http===200&&result.body?.ready===true)return;
       const error=clean(result.body?.error);
       const temporary=result.http>=500&&['MIRA_FRAME_VISION_PROVIDER_UNAVAILABLE',
         'MIRA_FRAME_IDENTITY_VERDICT_UNAVAILABLE','MIRA_FRAME_PROOF_TRANSPORT_FAILURE'].includes(error);
       await recordFailure(temporary?'MIRA_FRAME_VISION_PROVIDER_UNAVAILABLE':'MIRA_EXACT_VIDEO_PROOF_NEEDS_REVIEW');
     }).catch(async()=>recordFailure('MIRA_FRAME_VISION_PROVIDER_UNAVAILABLE'));
     EdgeRuntime.waitUntil(background);
     return json({ok:true,ready:false,runDate,status:'WAITING_PROOF',
       job_id:job.id,openart_history_id:plan.history_id,
       proof_attempt:plan.attempts,due_after_failure:plan.retry_after,
       next_action:'Same original router verifying existing video; not yet Meta published.'});
   }
   if(plan.kind==='NOT_APPLICABLE'&&job.status==='WAITING_PROOF'
      &&job.asset_manifest?.vision_resume_contract===MIRA_EXACT_VERIFICATION_RESUME)
     return json({ok:true,ready:false,status:job.status,code:plan.reason,
       next_action:'Preserve independent review; never clear a measured quality rejection.'});
 }

 // Heartbeat's existing preflight reuses the ONE immutable source-backed video.
 // One compare-and-swap claim, then the SAME authenticated media router checks
 // the true bytes, t=0/mid/end face >=0.940 and temporal movement in background.
 // No generation spend, additional scheduler, alternate publisher or auto-PASS.
 if(action==='preflight'&&sourceLed&&postType==='reel'&&!historical){
  const initial:any=sourceLedAutoVerifyCandidate({runDate,resolved:winnerContract,job,ob,postType,readyProviders});
  const candidate:any=initial.ok?initial:sourceLedRecoverableProofRetry({
    runDate,resolved:winnerContract,job,ob,postType,readyProviders
  });
  if(candidate.ok){
   if(typeof EdgeRuntime==='undefined'||typeof EdgeRuntime.waitUntil!=='function')
    return json({ok:false,error:'MIRA_PROOF_BACKGROUND_RUNTIME_UNAVAILABLE'},503);
   const claim=await db.from('powerhouse_instagram_media_jobs_v1')
    .update({status:'WAITING_PROOF',attempts:candidate.nextAttempts||1,selected_provider:'openart',
      provider_connection_state:'ASSET_MATERIALIZED',asset_manifest:candidate.assetManifest,
      last_error:null,next_action:'Original router verifying existing OpenArt video: face and temporal proof.',
      updated_at:new Date().toISOString()})
    .eq('id',job.id).eq('updated_at',job.updated_at)
    .eq('status',job.status).eq('attempts',job.attempts)
    .select('id').maybeSingle();
   if(claim.error)return json({ok:false,error:'MIRA_AUTO_PROOF_CLAIM_FAILED'},503);
   if(!claim.data)return json({ok:true,ready:false,status:'STATE_CHANGED_RETRY',runDate},409);
   const background=invoke(base,token,'powerhouse-instagram-media-router',{
     runDate,action:'submit_asset',postType:'reel',provider:'openart',
     assetManifest:candidate.assetManifest
   }).then(async result=>{
     if(result.http===200&&result.body?.ready===true)return;
     const code=clean(result.body?.error||'MIRA_EXACT_VIDEO_PROOF_INCOMPLETE').slice(0,150);
     console.error('MIRA_SOURCE_AUTO_VERIFY_REJECTED',runDate,code);
     await observeSourceAutoProofFailure(db,runDate,candidate.assetManifest.openart_history_id,code);
     const u=await db.from('powerhouse_instagram_media_jobs_v1')
      .update({last_error:'MIRA_AUTO_PROOF_FAILED:'+code,
        next_action:'Inspect real frame and temporal proof; never substitute or duplicate this video.',
        updated_at:new Date().toISOString()})
      .eq('id',job.id).eq('status','WAITING_PROOF').is('last_error',null);
     if(u.error)console.error('MIRA_AUTO_PROOF_WRITE_FAILED',u.error.code);
   }).catch(async error=>{
     console.error('MIRA_AUTO_PROOF_TRANSPORT_ERROR',clean(error?.message||error).slice(0,100));
     await observeSourceAutoProofFailure(db,runDate,candidate.assetManifest.openart_history_id,'MIRA_AUTO_PROOF_TRANSPORT_FAILED');
     const u=await db.from('powerhouse_instagram_media_jobs_v1')
      .update({last_error:'MIRA_AUTO_PROOF_TRANSPORT_FAILED',
        next_action:'Recover verifier transport within existing Heartbeat; no new generation.',
        updated_at:new Date().toISOString()})
      .eq('id',job.id).eq('status','WAITING_PROOF').is('last_error',null);
     if(u.error)console.error('MIRA_AUTO_PROOF_WRITE_FAILED',u.error.code);
   });
   EdgeRuntime.waitUntil(background);
   return json({ok:true,ready:false,runDate,postType,status:'WAITING_PROOF',
     proof_attempt:candidate.nextAttempts||1,
     openart_history_id:candidate.assetManifest.openart_history_id,
     next_action:'One existing video accepted for genuine frame/temporal verification; no Instagram provider create yet.'});
  }
 }


 // Preserve the exact in-flight verifier lease and diagnostic clock. Repeated
 // Heartbeat preflight must never overwrite updated_at or clear last_error:
 // that would indefinitely defer the bounded retry and discard face failures.
 // The CAS retry above is the ONLY automatic transition from WAITING_PROOF.
 if(action==='preflight'&&sourceLed&&job?.status==='WAITING_PROOF'&&
    job?.asset_manifest?.source_led_auto_verify_started===true){
  // A measured quality failure is not a transport retry. Supply the original
  // producer a source-locked preventative plan instead of repeating bad bytes.
  // This read-only plan never generates, approves or dispatches content.
  const preventive=planMiraPreventiveRecovery({runDate,resolved:winnerContract,job,ob});
  return json({ok:true,ready:false,runDate,postType,status:'WAITING_PROOF',
   proof_attempt:Number(job.attempts)||0,
   last_error:job.last_error||null,next_action:job.next_action||'Wait for original exact-media verifier.',
   preventive_recovery:preventive.eligible?preventive:null});
 }

 const existingAssetUrl=clean(job?.asset_manifest?.asset_url||job?.asset_manifest?.assetUrl);
 const existingProvider=clean(job?.asset_manifest?.provider||job?.selected_provider).toLowerCase();
 const assetMaterialized=!!existingAssetUrl && !!existingProvider && allowed.includes(existingProvider);
 // Preflight preserves in-flight provider asset and face/frame verification.
 // Only submit_asset may promote an artifact to PROOF_VERIFIED.
 const verifiedMedia=['PROOF_VERIFIED','READY_TO_PUBLISH','LIVE_PROVEN'].includes(clean(job?.status));
 const preservingWork=assetMaterialized&&['CLAIMED','GENERATING','VERIFYING','WAITING_PROOF'].includes(clean(job?.status));
 const state=verifiedMedia?clean(job.status):preservingWork?clean(job.status):assetMaterialized?'WAITING_PROOF':readyProviders.length?'WAITING_ASSET':'WAITING_PROVIDER_CONNECTION';
 const providerState=verifiedMedia?'READY':assetMaterialized?'ASSET_MATERIALIZED':readyProviders.length?'READY':'UNAVAILABLE';
 const baseRow={tenant_id:'canonical',publication_date:runDate,channel:'instagram',post_type:postType,status:state,required_provider:policy?.required_provider||null,selected_provider:job?.selected_provider||existingProvider||null,asset_manifest:job?.asset_manifest||{},proof_manifest:job?.proof_manifest||{},republish_forbidden:false,provider_connection_state:providerState,attempts:unchangedMediaPreflightAttempts(job),last_error:assetMaterialized?null:(readyProviders.length?null:'MEDIA_PROVIDER_UNAVAILABLE'),next_action:assetMaterialized?'Exact asset already materialized; submit it with required frame/image evidence for canonical vision proof.':readyProviders.length?'Producer must submit exact asset manifest to this router.':'Connect required OpenArt/Placid producer; fallback publication is forbidden.',updated_at:new Date().toISOString()};
 const row=retainMediaProofFailure(job,ob,baseRow);
 const write=await writeMediaPreflight(db,job,row);
 if(write.kind==='preserved')return json({ok:true,ready:false,runDate,postType,status:write.status,next_action:job?.next_action||'Existing producer owns this media job; resume its exact provider history.'});
 if(write.kind==='stale')return json({ok:true,ready:false,runDate,postType,status:'STATE_CHANGED_RETRY',next_action:'Reread the canonical job; never replay the stale snapshot.'},409);
 if(write.kind==='failed')return json({ok:false,error:'MEDIA_PREFLIGHT_WRITE_FAILED',code:write.code},500);
 if(!verifiedMedia&&noPublishDecisionHeld(ob))return json({ok:true,ready:false,runDate,postType,status:state,next_action:'An explicit no-publish decision is recorded for this day; the obligation stays closed.'});
 if(!verifiedMedia&&ob?.updated_at)await db.from('content_publication_obligations').update({status:'BLOCKED',last_error:row.last_error||'MEDIA_ASSET_REQUIRED',evidence:{...(ob?.evidence||{}),provider_routing_policy:policy,media_job_status:state},next_action:row.next_action,updated_at:new Date().toISOString()}).eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel','instagram').eq('updated_at',ob.updated_at).is('external_id',null);
 return json({ok:true,ready:verifiedMedia,runDate,postType,status:state,allowedProviders:allowed,requiredProvider:policy?.required_provider||null,readyProviders,canonical_mira_reference_id:MIRA_MASTER_REFERENCE_ID,canonical_mira_reference_url:MIRA_MASTER_REFERENCE_URL,allowed_generation_modes:MIRA_ALLOWED_REFERENCE_VIDEO_MODES,canonical_problem_id:expectedProblemId,mira_business_scene:expectedScene,source_catalog:'config/powerhouse-problem-library.json',caption_contract:MIRA_ENTREPRENEUR_CAPTION_CONTRACT});
});
