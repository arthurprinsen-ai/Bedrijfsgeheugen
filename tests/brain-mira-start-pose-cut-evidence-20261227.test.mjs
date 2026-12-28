import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMiraStartPosePrompt,checkMiraStartPosePrompt} from '../supabase/functions/_shared/mira-start-pose-brief.mjs';
import {checkMiraProducerPromptCompatibility} from '../supabase/functions/_shared/mira-preventive-quality-recovery.mjs';
import {assessMiraCutEvidence} from '../supabase/functions/_shared/mira-cut-evidence.mjs';
import {parseCutMeasurement} from '../netlify/functions/_instagram-cut-measurement.mjs';

const stream=(scores,fps=24)=>scores.map((s,i)=>`frame:${i} pts:${i} pts_time:${i/fps}\nlavfi.scene_score=${s.toFixed(6)}`).join('\n');
const take=(peak,at=60)=>Array.from({length:192},(_,i)=>i===0?1:i===at?peak:0.002);

test('fragments of the rejected prompts of 25, 26 and 27 December are refused before spending',()=>{
 for(const [text,code] of [
  ['vertical 9:16, no cuts. She looks calmly straight into the camera for the whole shot.','FRONTAL_POSE_CONTRADICTS_START_FRAME'],
  ['vertical 9:16, no cuts','FORMAT_NUMBER_RENDERS_AS_TEXT'],
  ['She lifts the cream coffee mug, takes a sip','MUG_OR_HAND_REACHES_FACE'],
  ['She slowly shakes her head once and sighs','STRONG_EXPRESSION_CHANGES_FACE'],
  ['Strakke close-up op gezicht en schouders','CLOSE_UP_CONTRADICTS_START_FRAME'],
  ['Camera volledig vast op een statief','EQUIPMENT_WORD_RENDERS_AS_OBJECT'],
  ['Mira kijkt de hele opname rustig frontaal in de camera','FRONTAL_POSE_CONTRADICTS_START_FRAME'],
  ['','PROMPT_REQUIRED']])
  assert.ok(checkMiraStartPosePrompt(text).violations.includes(code),`${code}: ${text}`);
});
test('both daily prompts keep the start pose, move the hands and pass both prompt checks',()=>{
 const [a,b]=[buildMiraStartPosePrompt(1),buildMiraStartPosePrompt(2)];
 assert.notEqual(a,b);
 for(const p of [a,b]){
  assert.deepEqual(checkMiraStartPosePrompt(p).violations,[]);
  assert.deepEqual(checkMiraProducerPromptCompatibility(p).violations,[]);
 }
});
test('the measurement reads every frame pair and refuses an incomplete decode',()=>{
 const m=parseCutMeasurement(stream(take(0.0417)),8);
 assert.equal(m.frame_pairs,191);assert.equal(m.largest_change,0.0417);assert.equal(m.largest_change_at,2.5);
 assert.equal(parseCutMeasurement(stream(take(0.0417).slice(0,120)),8),null);
 assert.equal(parseCutMeasurement('',8),null);
});
test('a measured cut always rejects; a clean take is evidence with its limits stated',()=>{
 const at=peak=>assessMiraCutEvidence(parseCutMeasurement(stream(take(peak)),8));
 assert.equal(at(0.2485).hard_cut,true);
 const clean=at(0.0417);
 assert.equal(clean.hard_cut,false);
 assert.match(clean.text,/can NOT detect a slow crossfade/);
 for(const bad of [null,{},{contract:'x'},{contract:'mira-every-frame-cut-measurement-v1',frame_pairs:191,largest_change:null,largest_change_at:0}])
  assert.deepEqual(assessMiraCutEvidence(bad),{available:false,hard_cut:false,text:''});
});
test('the verifier rejects a measured cut at any score',()=>{
 const v=readFileSync('supabase/functions/powerhouse-instagram-temporal-verifier/index.ts','utf8');
 assert.match(v,/const pass=!cut\.hard_cut&&v\.single_continuous_take===true/);
 assert.match(v,/Number\(v\.confidence\)>=\(cut\.available\?MIRA_TEMPORAL_MIN_CONFIDENCE:MIRA_TEMPORAL_MIN_WITHOUT_MEASUREMENT\);/);
 const r=readFileSync('supabase/functions/powerhouse-instagram-media-router/index.ts','utf8');
 assert.ok(r.indexOf('MIRA_PROMPT_CONTRADICTS_START_FRAME')<r.indexOf('ORIGINAL_EXACT_CLAIM_PREFLIGHT_REQUIRED'));
});
