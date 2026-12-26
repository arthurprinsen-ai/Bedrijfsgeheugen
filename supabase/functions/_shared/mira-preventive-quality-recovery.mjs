import {MIRA_START_FRAME_URL,MIRA_END_FRAME_URL} from './mira-canonical-face.mjs';
// Source-led Mira: tell the original producer HOW to recover from a measured quality
// rejection before spending more OpenArt credits. This is not an approval or a
// publisher. Only independent exact-media verification can promote a candidate.
const FACE=/^VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH:(start|middle|end):face=(\d+(?:\.\d+)?):openart=([A-Za-z0-9]+)$/;
const MOTION=/^MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED:confidence=(\d+(?:\.\d+)?):openart=([A-Za-z0-9]+)$/;
const NATIVE=/^MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH:(\d{2,5})x(\d{2,5}):openart=([A-Za-z0-9]+)$/;
const clean=value=>String(value??'').trim();
export const MIRA_PREVENTIVE_RECOVERY_CONTRACT='mira-original-owner-pre-generation-quality-feedback-v1';

export const MIRA_PRODUCER_MOTION_COMPATIBILITY_CONTRACT='mira-recognizable-face-and-genuine-human-motion-v1';

export const MIRA_PROVIDER_OUTPUT_PRESPEND_CONTRACT='mira-native-provider-output-prespend-v1';
// Measured face-gate outcomes of real, paid, independently verified OpenArt
// generations. A model whose best measured face score stays below the gate is
// NOT spendable again until a new candidate is justified by new evidence.
export const MIRA_FACE_GATE_MIN=0.90;
export const MIRA_MODEL_FACE_EVIDENCE=Object.freeze([
  // Native OpenArt result verified 24 Nov; the terminal frame failed the
  // original independent face gate. Format compliance is not identity proof.
  Object.freeze({model:'wan3-0',modes:['element2video'],best_face_score:0.920,
    rejected_histories:['YIsid7ndXoQRyMBHsGvq'],observed:['2026-11-24'],
    source:'canonical media job b1ea15d9-7c9b-4667-8ac4-f9cc43147e4b; independent end-frame rejection',
    observed_frame:'end',native_format:'1080x1920/8s/30fps/silent',quoted_credits:640}),
  Object.freeze({model:'veo3-1',modes:['image2video','element2video'],best_face_score:0.9,
    rejected_histories:['6GYKFxqd9aif8WacnMnL','B5uX1JhoC8hl0kiFTrnl'],
    observed:['2026-11-03','2026-11-07'],source:'brain_failure_occurrences VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH'})
]);
export const MIRA_WAN27_PROVIDER_OBSERVATION=Object.freeze({
  model:'wan2-7',mode:'image2video',requested_resolution:'1080p',
  actual_width:1292,actual_height:1604,actual_duration:8.08,
  actual_has_audio:true,history_id:'4y4xrXvVDidv9gUDQZea',
  authoritative_reference:'https://www.alibabacloud.com/help/en/model-studio/image-to-video-general-api-reference'
});

/**
 * Prevent billing when the original fixed master cannot yield a provable
 * EXACT 1080x1920 mute Reel with the selected provider control surface.
 * This is an output-format preflight, NOT an identity or publication approval.
 * Never accept caller assertions about the native output as evidence.
 */
export function assessMiraProviderBeforeSpend({model,mode,params,masterReferenceId}={}){
  const name=String(model??'').trim().toLowerCase();
  const kind=String(mode??'').trim().toLowerCase();
  const p=params&&typeof params==='object'?params:{};
  const base={contract:MIRA_PROVIDER_OUTPUT_PRESPEND_CONTRACT,approved_for_publish:false,
    actual_media_verified:false,requires_identity_and_motion_proofs:true,
    output_requirement:'native-1080x1920-mp4-no-audio'};
  if(masterReferenceId!=='Yjqu4D7v76HABNPmQPj1')
    return {...base,ok:false,code:'MIRA_ORIGINAL_MASTER_REQUIRED'};
  if(!['image2video','element2video'].includes(kind))
    return {...base,ok:false,code:'MIRA_SOURCE_ANCHORED_GENERATION_REQUIRED'};
  // Kling 3 Omni names its 1080p tier 'pro' (std/pro/4k); every other model uses '1080p'.
  const klingPro=name==='kling-3-omni'&&kind==='element2video'&&String(p.resolution??'').toLowerCase()==='pro';
  if((String(p.resolution??'').toLowerCase()!=='1080p'&&!klingPro)||Number(p.duration)!==8||Number(p.videoCount)!==1)
    return {...base,ok:false,code:'MIRA_NATIVE_REEL_SETTINGS_REQUIRED'};
  const faceRecord=MIRA_MODEL_FACE_EVIDENCE.find(r=>r.model===name&&r.modes.includes(kind));
  // No caller-supplied bypass: only a reviewed source change to the evidence
  // list above (new measured score) can re-enable a model.
  if(faceRecord&&Number(faceRecord.best_face_score)<MIRA_FACE_GATE_MIN)
    return {...base,ok:false,code:'MIRA_MODEL_FACE_GATE_FAILED_BEFORE',
      best_recorded_face_score:faceRecord.best_face_score,required_face_score:MIRA_FACE_GATE_MIN,
      rejected_histories:faceRecord.rejected_histories,
      reason:'This model/mode produced Mira videos that failed the independent face gate on real paid runs. Spending again would repeat a known failure.',
      recommended_action:'Choose a different model/route and update MIRA_MODEL_FACE_EVIDENCE only through a reviewed PR with new measured evidence; never resubmit rejected histories.'};
  if(name==='wan2-7'&&kind==='image2video'){
    return {...base,ok:false,code:'MIRA_WAN27_IMAGE_RATIO_NOT_EXACT_REEL',
      observed:MIRA_WAN27_PROVIDER_OBSERVATION,
      reason:'Wan 2.7 I2V resolution is a pixel-count tier. The provider preserves input aspect ratio; OpenArt Wan image2video has no aspect-ratio or mute output control. Actual 1080p result was 1292x1604 with audio.',
      recommended_action:'Use a verified native-9:16, mute-capable provider mode with immutable Mira master, or obtain a separately approved original-master-preserving 9:16 input workflow.'};
  }
  // OpenArt's current connected, model-specific FORM for Wan 3.0
  // element2video (read on 2026-11-17) exposes explicit 9:16, 1080p,
  // duration 8 and audio:false. This allows ONE source-locked, exclusively
  // claimed QUALITY TEST under an independently verified <=640-credit quote.
  // It does NOT certify actual video geometry, silence, identity or motion;
  // the original native-MP4/frame/temporal verifier remains the only approval.
  // Unlike Wan 2.7 image2video, this is a different model and reference route.
  // A later observed quality failure must enter immutable MIRA_MODEL_FACE_EVIDENCE
  // before any retry, and a new exact history must never be silently recycled.
  if(name==='wan3-0'&&kind==='element2video'&&
     p.aspectRatio==='9:16'&&p.audio===false&&
     (!p.mode||p.mode==='standard')){
    return {...base,ok:true,code:'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY',
      evidence:'Connected OpenArt Wan 3.0 element2video model form: resolution 1080p, aspectRatio 9:16, audio false, duration 8, videoCount 1.',
      model:'wan3-0',generation_mode:'element2video',
      requires_verified_original_project_and_credit_quote:true,
      max_quote_credits:640,
      actual_media_verified:false,approved_for_publish:false,
      requires_native_mp4_frame_and_temporal_verifier:true,
      one_exclusive_source_locked_candidate_only:true};
  }
  // Kling 3 Omni element2video: connected OpenArt form (read 16 Dec 2026) exposes
  // aspectRatio 9:16, generateSound false, resolution pro (1080p tier), duration 8.
  // ONE source-locked quality test under a quote of at most 300 credits (the daily
  // ceiling is 400, the run ceiling 300). No face evidence exists yet, so the face
  // gate (0.940) stays fully in force and the independent verifier is the only approval.
  if(name==='kling-3-omni'&&kind==='element2video'&&klingPro&&
     p.aspectRatio==='9:16'&&p.generateSound===false){
    return {...base,ok:true,code:'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY',
      evidence:'Connected OpenArt Kling 3 Omni element2video form: resolution pro, aspectRatio 9:16, generateSound false, duration 8, videoCount 1; quoted 280 credits.',
      model:'kling-3-omni',generation_mode:'element2video',
      requires_verified_original_project_and_credit_quote:true,
      max_quote_credits:300,
      actual_media_verified:false,approved_for_publish:false,
      requires_native_mp4_frame_and_temporal_verifier:true,
      one_exclusive_source_locked_candidate_only:true};
  }
  // Literal-frame route (17 Dec 2026): element2video drifted (0.80, 0.88) because
  // the master shows a small face in a 4:5 office shot. The 9:16 crop of that same
  // master as first and last frame keeps identity; the verifier still decides.
  if(name==='veo3-1'&&kind==='image2video'&&p.mode==='lite'&&
     p.aspectRatio==='9:16'&&p.generateAudio===false&&
     p.startFrameUrl===MIRA_START_FRAME_URL&&
     (p.endFrameUrl==null||p.endFrameUrl===''||p.endFrameUrl===MIRA_START_FRAME_URL||p.endFrameUrl===MIRA_END_FRAME_URL)){
    // 20 Dec 2026 (Arthur): start frame ONLY, no end frame. A last frame equal to the first
    // read as a looped still to the temporal verifier. An end frame, when sent, must still be the master crop.
    return {...base,ok:true,code:'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY',
      evidence:'Connected OpenArt Veo 3.1 image2video form (read 17 Dec 2026): startFrame, endFrame, 1080p, 9:16, generateAudio false, duration 8, mode lite; quoted 240 credits.',
      model:'veo3-1',generation_mode:'image2video',start_frame_url:MIRA_START_FRAME_URL,
      requires_verified_original_project_and_credit_quote:true,
      max_quote_credits:300,
      actual_media_verified:false,approved_for_publish:false,
      requires_native_mp4_frame_and_temporal_verifier:true,
      one_exclusive_source_locked_candidate_only:true};
  }
  // Only the observed Veo3.1 control surface has both explicit 9:16 and mute
  // settings and a historical actual native 1080x1920 result. Its past face
  // failures remain valid; compatibility here does NOT endorse retrying Veo.
  if(name==='veo3-1'&&(kind==='image2video'||kind==='element2video')&&
     p.aspectRatio==='9:16'&&p.generateAudio===false){
    return {...base,ok:true,code:'FORMAT_CONTROLS_PROVEN_ONLY',
      evidence:'Prior original OpenArt Veo3.1 image2video returned native 1080x1920 without audio; facial continuity still failed independent validation.',
      do_not_reuse_rejected_history:true,
      eligible_for_new_approved_candidate_only:true};
  }
  return {...base,ok:false,code:'MIRA_PROVIDER_OUTPUT_CONTRACT_UNPROVEN',
    reason:'This model/mode has no independently verified native 1080x1920 and mute output contract for the canonical original master. Do not incur generation credits by guessing its response dimensions.',
    recommended_action:'Inspect actual model form and producer controls, then add provider-backed exact-media evidence under the existing guarded PR before enabling spending.'};
}


// The previous real model prompts asked to lock the face and every facial pixel
// throughout the video while the actual independent temporal gate required
// natural visible HUMAN movement. Reject that impossible brief BEFORE credits
// are spent. Stable identity is not the same as a literal frozen facial plate.
export function checkMiraProducerPromptCompatibility(prompt=''){
 const source=String(prompt??'');
 const p=source.toLowerCase().replace(/\s+/g,' ');
 const violations=[];
 if(/(?:frozen (?:facial|face|head|portrait)|freeze (?:the )?(?:face|head|person|entire person)|(?:lock|preserve) (?:every|all) (?:facial|face) (?:landmarks(?: and pixels?)?|pixels?)|(?:face|facial area|entire head) (?:is|are|must be|as) (?:a )?(?:photographically )?frozen (?:photographic )?plate|(?:pixel-perfect|identical) (?:facial|face) pixels?)/i.test(p))
   violations.push('IMPOSSIBLE_FROZEN_FACE_REQUIREMENT');
 if(/(?:no (?:blinking|blink|breathing|human motion|facial animation|facial movement|head movement|hand movement)|(?:do not|never) (?:blink|breathe|move (?:her |the )?(?:head|hands|face)|have her move))/i.test(p))
   violations.push('SUPPRESSED_NATURAL_HUMAN_MOTION');
 if(/(?:motion only (?:in|on|of) (?:the )?(?:background|desk|phone|object)|(?:entire person|whole body) (?:perfectly |completely )?(?:still|static)|still (?:portrait|photo) (?:with|on) (?:moving|animated) background)/i.test(p))
   violations.push('BACKGROUND_ONLY_FAKE_VIDEO');
 if(!/(?:finger|hand|blink|breathing|human|head|gesture|interact)/i.test(source))
   violations.push('NO_GROUNDED_HUMAN_ACTION');
 return {ok:violations.length===0,contract:MIRA_PRODUCER_MOTION_COMPATIBILITY_CONTRACT,violations};
}

export function buildMiraSourceLockedMotionBrief({scene,masterReferenceId,runDate}={}){
 const frozenScene=String(scene??'').trim();
 const master=String(masterReferenceId??'').trim();
 if(!frozenScene||!master||!/^20\d{2}-\d{2}-\d{2}$/.test(String(runDate??'')))
   return {ok:false,contract:MIRA_PRODUCER_MOTION_COMPATIBILITY_CONTRACT,reason:'MISSING_FROZEN_SOURCE_OR_ORIGINAL_MASTER'};
 const prompt=[
  'Produce ONE photorealistic 8-second continuous-shot Instagram Reel, true native full-bleed 1080x1920 portrait 9:16. No black bars, text overlays, camera cuts, pan, zoom, reframing or identity swaps.',
  'Use only the original approved Mira master reference as the actual original start/end frame input according to the currently permitted image2video contract. Preserve the SAME recognizable adult woman: face structure, age, hair, skin features and clothing. Keep her entire face unobscured, naturally framed and consistently illuminated, without redesign, morphing, beautifying, flicker or extreme head turns.',
  'Keep the already-frozen source scene exactly: '+frozenScene,
  'The character must be visibly alive throughout the shot: subtle natural blinking, small plausible breathing and one small unhurried HAND/finger interaction with the existing object already present in the approved scene. One continuous human action with physically coherent face and hand movement, no slideshow, still photograph animation or background-only motion.',
  'Prioritize identity and a coherent living human over exaggerated expression. Keep the person clearly alive yet physically realistic, with limited, coherent natural micro-expressions. Avoid static slideshow effects while keeping movement restrained enough for original-master face verification at first, middle and last frame.',
  'No voice, music, logos, legible third-party app brands, new characters, invented claims or altered editorial context. Output a genuinely NEW OpenArt provider history in the original project; do not reuse a rejected history.'
 ].join(' ');
 const compatibility=checkMiraProducerPromptCompatibility(prompt);
 if(!compatibility.ok)return {ok:false,contract:MIRA_PRODUCER_MOTION_COMPATIBILITY_CONTRACT,reason:'PRODUCER_BRIEF_SELF_CONTRADICTORY',violations:compatibility.violations};
 return {ok:true,contract:MIRA_PRODUCER_MOTION_COMPATIBILITY_CONTRACT,
  run_date:runDate,official_master_reference_id:master,scene:frozenScene,
  permitted_generation_mode:'image2video',native_dimensions:'1080x1920',
  duration_seconds:8,requires_real_human_motion:true,
  source_and_identity_unchanged:true,openart_credits_cap_enforced_externally:true,
  prompt,compatibility};
}



export function planMiraPreventiveRecovery({runDate,resolved,job,ob}={}){
 const error=clean(job?.last_error);
 const face=FACE.exec(error),motion=MOTION.exec(error),native=NATIVE.exec(error);
 const rejected=face?.[3]||motion?.[2]||native?.[3]||'';
 const failureClass=native?'NATIVE_VIDEO_FORMAT_INVALID':face?'FACE_REFERENCE_OR_FRAMING_DRIFT':motion?'TEMPORAL_HUMAN_MOTION_INSUFFICIENT':null;
 const immutableWinner=clean(resolved?.winner_recommendation_id);
 const sourceLocked=resolved?.kind==='approved_source_led' && !!immutableWinner &&
   !!clean(resolved?.scene) && !!clean(resolved?.openart_history_id);
 const sideEffectAbsent= !clean(ob?.external_id) && !ob?.live_proven_at &&
   ob?.evidence?.republish_forbidden!==true && job?.republish_forbidden!==true;
 const valid=!!runDate && sourceLocked && job?.status==='WAITING_PROOF' &&
   !!failureClass && !!rejected && sideEffectAbsent &&
   !!clean(job?.asset_manifest?.openart_project_id) &&
   clean(job?.asset_manifest?.openart_history_id)===clean(resolved.openart_history_id) &&
   clean(job?.asset_manifest?.recommendation_id)===immutableWinner;
 if(!valid)return {eligible:false,contract:MIRA_PREVENTIVE_RECOVERY_CONTRACT,reason:'NO_VERIFIED_SAME_OWNER_QUALITY_REJECTION'};
 // Concrete model feedback based on actual measured failure. Do NOT rewrite
 // the source winner or old evidence; only a newly generated distinct history
 // may be submitted for all the original verifier/publisher gates.
 const producerInstructions=native
  ? 'Real original MP4 is '+native[1]+'x'+native[2]+', not native 1080x1920. Select a model/setting that emits actual 9:16 full-bleed 1080x1920 video. Do not trust input manifest, letterbox, pad JPEG frames or rescale a previous history. Keep the fixed approved Mira master, frozen source and natural one-take motion.'
  :face
  ? 'Before requesting a new 9:16 generation, prevent letterboxing, black bars and face crops. Use the unchanged official Mira master as literal start/end reference. Keep her full recognizable face clear, centered and in stable light throughout; preserve approved parking-app scene, with authentic natural hand and expression motion. Reject a model output that is not full-bleed native portrait. Never relabel or re-score rejected frames.'
  : 'Create a single uninterrupted photorealistic 9:16 live scene with subtle but visible real human head, hand, blink and object interaction and consistent perspective; avoid slideshow, still-image pan/zoom, scene cuts and morphing. Use the unchanged official Mira master as literal start/end reference. Do not recycle this temporal-failed history.';
 return {
  eligible:true,
  contract:MIRA_PREVENTIVE_RECOVERY_CONTRACT,
  state:'AWAITING_NEW_SOURCE_LOCKED_CANDIDATE',
  failure_class:failureClass,
  rejected_history_id:rejected,
  observed_confidence:native?null:Number(face?.[2]||motion?.[1]),
  observed_native_width:native?Number(native[1]):null,
  observed_native_height:native?Number(native[2]):null,
  required_face_confidence:0.90,
  required_temporal_confidence:0.90,
  frozen_run_date:runDate,
  frozen_winner_recommendation_id:immutableWinner,
  frozen_scene:clean(resolved.scene),
  original_openart_history_id:clean(resolved.openart_history_id),
  existing_openart_project_id:clean(job.asset_manifest.openart_project_id),
  official_master_reference_id:clean(job.asset_manifest.openart_reference_id),
  permitted_format:'OPENART_NEW_MP4_NATIVE_1080x1920',
  generation_mode:'image2video',
  bounded_new_generations_per_decision:1,
  approved_executor:'EXISTING_CANONICAL_MIRA_PRODUCER_ONLY',
  producer_instructions:producerInstructions,
  // Compatible human-motion brief follows the existing frozen source. Before
  // any paid provider call, original producer must also lint its FINAL prompt.
  motion_compatible_brief:buildMiraSourceLockedMotionBrief({
    scene:resolved.scene,masterReferenceId:job.asset_manifest.openart_reference_id,runDate
  }),
  candidate_must_have_distinct_history:true,
  source_and_caption_must_remain_unchanged:true,
  verified_actual_three_frames_required:true,
  independent_temporal_proof_required:true,
  protected_replacement_contract_required:true,
  meta_create_allowed_before_exact_media_pass:false,
  fallback_static_claims_reel_success:false,
  never_lower_thresholds:true,
  action:'GENERATE_AND_PREVALIDATE_DIFFERENT_MEDIA_THEN_SUBMIT_TO_ORIGINAL_ROUTER'
 };
}
