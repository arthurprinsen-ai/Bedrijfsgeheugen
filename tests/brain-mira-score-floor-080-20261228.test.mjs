import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MIRA_IDENTITY_MIN_CONFIDENCE,MIRA_TEMPORAL_MIN_CONFIDENCE,MIRA_TEMPORAL_MIN_WITHOUT_MEASUREMENT} from '../supabase/functions/_shared/mira-canonical-face.mjs';
import {checkHistoricalMiraHistoryRejection,rejectedOnlyByOldScoreBar} from '../supabase/functions/powerhouse-instagram-media-router/preflight-write.mjs';
import {buildMiraStartPosePrompt} from '../supabase/functions/_shared/mira-start-pose-brief.mjs';

const motion=(score,bar)=>({outcome:'MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED',temporal_confidence:score,minimum_required_temporal_confidence:bar});
const face=(score,bar)=>({outcome:'VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH',face_identity_confidence:score,minimum_required_face_confidence:bar});
const store=rows=>({from:()=>({select(){return this;},like(){return this;},limit:async()=>({data:rows.map((evidence,i)=>({occurrence_id:'o'+i,evidence})),error:null})})});

test('owner decision 28 Dec 2026: 0.80 floor, and 0.90 when the frames were not measured',()=>{
 assert.deepEqual([MIRA_IDENTITY_MIN_CONFIDENCE,MIRA_TEMPORAL_MIN_CONFIDENCE,MIRA_TEMPORAL_MIN_WITHOUT_MEASUREMENT],[0.80,0.80,0.90]);
});
test('concrete defects reject at any score',()=>{
 const t=readFileSync('supabase/functions/powerhouse-instagram-temporal-verifier/index.ts','utf8');
 for(const rule of ['!cut.hard_cut','v.single_continuous_take===true','v.continuous_motion_verified===true','v.scene_continuity_verified===true','v.identity_continuity_verified===true','v.human_motion_verified===true','v.realistic_camera_motion===true','v.slideshow_detected===false','v.still_image_animation_detected===false'])
  assert.ok(t.includes(rule),rule);
 const m=readFileSync('supabase/functions/powerhouse-instagram-media-verifier/index.ts','utf8');
 for(const rule of ['verdict.face_identity_match===true','verdict.text_dominant===false','verdict.placeholder_detected===false','verdict.brand_template_dominant===false'])
  assert.ok(m.includes(rule),rule);
});
test('the 28 December take may be verified again; real defects and new rejections stay permanent',async()=>{
 assert.equal(rejectedOnlyByOldScoreBar(motion(0.87,0.9)),true);
 assert.equal(rejectedOnlyByOldScoreBar(face(0.87,0.9)),true);
 for(const e of [face(0.35,0.9),motion(0.87,0.8),motion(0.79,0.8),motion(null,0.9),{outcome:'MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH'},undefined])
  assert.equal(rejectedOnlyByOldScoreBar(e),false,JSON.stringify(e));
 const kind=async rows=>(await checkHistoricalMiraHistoryRejection(store(rows),'kfSmcoTLPTq7hVQYthzE')).kind;
 assert.equal(await kind([motion(0.87,0.9)]),'clear');
 assert.equal(await kind([motion(0.87,0.9),face(0.3,0.9)]),'rejected');
});
test('no variant asks for writing: that bent the head and hid the face angle',()=>{
 for(const n of [1,2]){assert.doesNotMatch(buildMiraStartPosePrompt(n),/writes|notebook|\bpen\b/);assert.match(buildMiraStartPosePrompt(n),/types/);}
});
