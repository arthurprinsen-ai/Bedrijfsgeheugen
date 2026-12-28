import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {instagramFrameSamplePoints,instagramTemporalContextSamplePoints} from '../netlify/functions/_instagram-frame-sampling.mjs';

test('face-gated frames stay exactly start/middle/end',()=>{
 assert.deepEqual(instagramFrameSamplePoints(8).map(p=>p[0]),['start','middle','end']);
});

test('temporal context frames are extra, in-range and never named like face-gated frames',()=>{
 const pts=instagramTemporalContextSamplePoints(8);
 assert.equal(pts.length,4);
 for(const [name,s] of pts){assert.match(name,/^context_\d$/);assert.ok(s>0&&s<7.75);}
 assert.throws(()=>instagramTemporalContextSamplePoints(0),/INVALID_VIDEO_DURATION/);
});

test('extractor returns context frames separately from the face-gated frames',()=>{
 const s=readFileSync('netlify/functions/instagram-video-frames.mjs','utf8');
 assert.match(s,/mediaUrl,duration,frames,context_frames\}/);
 assert.match(s,/frames=await load\(points,'full'\),context_frames=await load\(contextPoints,'context'\)/);
});

test('router face loop is unchanged and context frames only go to the temporal verifier',()=>{
 const s=readFileSync('supabase/functions/powerhouse-instagram-media-router/index.ts','utf8');
 assert.match(s,/for\(const f of frames\)\{/);
 assert.match(s,/temporal-verifier',\{publicationDate:runDate,videoSha256:final\.sha256,frames,contextFrames,cutMeasurement:fb\.cut_measurement\?\?null\}/);
 assert.match(s,/\['start','middle','end'\]\.every\(position=>fps\.some/);
});

test('temporal verifier keeps every pass condition and the owner-decided floor',()=>{
 const s=readFileSync('supabase/functions/powerhouse-instagram-temporal-verifier/index.ts','utf8');
 assert.match(s,/slice\(0,6\)/);
 assert.match(s,/Number\(v\.confidence\)>=\(cut\.available\?MIRA_TEMPORAL_MIN_CONFIDENCE:MIRA_TEMPORAL_MIN_WITHOUT_MEASUREMENT\)/);
 assert.match(s,/v\.single_continuous_take===true&&v\.continuous_motion_verified===true/);
 assert.match(s,/v\.slideshow_detected===false&&v\.still_image_animation_detected===false/);
});
