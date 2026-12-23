import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MIRA_START_FRAME_URL,MIRA_MASTER_REFERENCE_ID} from '../supabase/functions/_shared/mira-canonical-face.mjs';
import {assessMiraProviderBeforeSpend as assess} from '../supabase/functions/_shared/mira-preventive-quality-recovery.mjs';

const params={resolution:'1080p',duration:8,videoCount:1,aspectRatio:'9:16',generateAudio:false,mode:'lite',
 startFrameUrl:MIRA_START_FRAME_URL,endFrameUrl:MIRA_START_FRAME_URL};
const call=(p,mode='image2video')=>assess({model:'veo3-1',mode,params:p,masterReferenceId:MIRA_MASTER_REFERENCE_ID});

test('Veo 3.1 with the master crop as first and last frame is claimable within 300 credits',()=>{
 const v=call(params);
 assert.equal(v.code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
 assert.equal(v.max_quote_credits,300);
 assert.equal(v.approved_for_publish,false);
});
test('start frame only (no end frame) is claimable within 300 credits',()=>{
 const {endFrameUrl,...startOnly}=params;
 for(const p of [startOnly,{...startOnly,endFrameUrl:null}]){
  const v=call(p);
  assert.equal(v.code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
  assert.equal(v.max_quote_credits,300);
  assert.equal(v.approved_for_publish,false);
 }
});
test('any other frame, tier or mode is not claimable',()=>{
 for(const p of [{...params,startFrameUrl:'https://example.com/x.jpg'},{...params,endFrameUrl:'https://example.com/y.jpg'},{...params,mode:'normal'}])
  assert.notEqual(call(p).code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
 assert.notEqual(call(params,'element2video').code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
});
test('the start frame ships with the site as a 1080x1920 JPEG',()=>{
 const b=readFileSync(new URL('..'+new URL(MIRA_START_FRAME_URL).pathname,import.meta.url));
 const i=b.indexOf(Buffer.from([0xff,0xc0]));
 assert.deepEqual([b.readUInt16BE(i+7),b.readUInt16BE(i+5)],[1080,1920]);
});
