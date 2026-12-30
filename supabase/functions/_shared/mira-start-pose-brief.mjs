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
