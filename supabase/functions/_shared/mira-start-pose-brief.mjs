// The Veo prompt must continue the fixed start frame, never contradict it.
// Measured 16-27 Dec 2026: a face in the angle of the start frame scores 0.97-0.99,
// a frontal face 0.81-0.88, a mug in front of the face 0.30-0.45 (gate 0.90).
export const MIRA_START_POSE_CONTRACT='mira-continue-start-pose-v1';

const RULES=[
  ['FRONTAL_POSE_CONTRADICTS_START_FRAME',/\bfronta(?:al|l|lly)\b|\b(?:look\w*|eyes|kijk\w*)\b[^.;]{0,60}\b(?:into|in|at) (?:the |de )?camera\b/i],
  ['CLOSE_UP_CONTRADICTS_START_FRAME',/\bclose-?\s?up\b/i],
  ['MUG_OR_HAND_REACHES_FACE',/\b(?:sips?|drinks?|drinkt|slok)\b|\b(?:lifts?|raises?)\b[^.;]{0,30}\bmug\b/i],
  ['EQUIPMENT_WORD_RENDERS_AS_OBJECT',/\b(?:tripod|statief)\b/i],
  ['FORMAT_NUMBER_RENDERS_AS_TEXT',/\b9\s?:\s?16\b|\b1080\b/i],
  ['STRONG_EXPRESSION_CHANGES_FACE',/\b(?:sighs?|exasperated|frowns?|zucht|shakes? her head)\b/i]
];

export function checkMiraStartPosePrompt(prompt=''){
  const text=String(prompt??'').replace(/\s+/g,' ').trim();
  const violations=text?RULES.filter(([,rule])=>rule.test(text)).map(([code])=>code):['PROMPT_REQUIRED'];
  return {ok:violations.length===0,contract:MIRA_START_POSE_CONTRACT,violations};
}

const ACTIONS=[
  'in one relaxed movement she lowers the coffee mug onto the desk, lets go of it, then rests that hand on the laptop and types and scrolls at a normal pace',
  'in one relaxed movement she lowers the coffee mug onto the desk, then pulls the laptop a little closer and types a short message with both hands'
];

export function buildMiraStartPosePrompt(attempt=1){
  return [
    'Continue directly from the start frame: the same woman with shoulder-length brown hair and an olive green sweater sits at the same wooden desk in the same bright open-plan office.',
    'Keep the framing and the three-quarter angle of her head from the start frame for all eight seconds. She keeps looking down towards the desk with the same calm, small closed-mouth smile and blinks naturally.',
    `Clear hand action: ${ACTIONS[Number(attempt)===2?1:0]}. Her arms and shoulders move along naturally.`,
    'Her whole face stays visible and evenly lit. In the blurred background one colleague walks past and others keep working.',
    'Real handheld phone footage with slight natural camera sway, at the same distance throughout. One uninterrupted shot, silent, without any lettering added to the image.'
  ].join(' ');
}

// The only admitted library starter repeats the 28-30 Dec mug/laptop scene.
// This explicit future hold is removed only after independent distinct-start and
// temporal story proof is implemented and verified in the original protected route.
export function miraCreativeHoldRequired(runDate,resolved){
 return /^\d{4}-\d{2}-\d{2}$/.test(String(runDate||''))&&runDate>='2026-12-31'&&resolved?.kind==='approved_frozen_library_mapping';
}

// REVIEW CANDIDATE. Source-bound read-only handoff while the future library
// creative hold is active. This never approves an image, claim or publication.
// Only use the existing resolver result, not a caller-supplied storyboard.
export const MIRA_DISTINCT_CREATIVE_HANDOFF='mira-distinct-creative-handoff-v1';
export function buildMiraDistinctCreativeHandoff(runDate,resolved){
 const base={contract:MIRA_DISTINCT_CREATIVE_HANDOFF,state:'SOURCE_SCOPE_UNVERIFIED',
   may_spend:false,may_claim:false,may_publish:false,proof_verified:false};
 if(!miraCreativeHoldRequired(runDate,resolved)||resolved?.ok!==true)return base;
 const id=String(resolved.winner_recommendation_id||''),sourceHash=String(resolved.source_hash||''),
   problemId=String(resolved.problem?.id||''),scene=String(resolved.problem?.scene||'');
 const date=new Date(runDate+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==runDate||
    resolved.run_date!==runDate||!/^[a-f0-9]{64}$/.test(sourceHash)||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)||
    !/^PH-P[0-9]{3}$/.test(problemId)||!scene.trim())return base;
 const priorDates=[3,2,1].map(n=>new Date(date.getTime()-n*86400000).toISOString().slice(0,10));
 return {...base,state:'INDEPENDENT_DISTINCT_START_REVIEW_REQUIRED',publication_date:runDate,
   winner_recommendation_id:id,source_hash:sourceHash,canonical_problem_id:problemId,
   exact_source_scene:scene,prior_story_comparison_dates:priorDates,
   original_review_action:{action:'review_creative_start',requires_existing_openart_image:true,verification_role:'creative_start_candidate',required_fields:['mediaUrl','motionPlan'],readback_only_for_producer:true,may_spend:false,may_claim:false,may_publish:false},
   next_action:'Beoordeel een werkelijk nieuw startbeeld én de bewegingsopzet onafhankelijk tegen exact dit bevroren dagonderwerp en de drie vorige originele verhalen. Geen nieuwe providerkosten, claim of publicatie zonder de originele toelating.',
   source_bound_review_brief:'Toets de nieuwe fictieve Mira-startafbeelding en concrete bewegingsopzet uitsluitend aan deze bevroren scène: '+scene+' Behoud de officiële Mira-identiteit, zichtbaar gezicht en een werkelijk afwijkende handeling. Vergelijk met de drie vorige originele video’s; een andere hash of setting alleen volstaat niet.',
   completion_requirements:['existing original frozen winner and source hash','exact provider image and canonical master readback','independent source-scene, identity and distinct-story review','independent source-bound motion plan','after any separately authorized original generation: actual exact video temporal and story proof','existing exclusive producer and publisher gates']};
}
