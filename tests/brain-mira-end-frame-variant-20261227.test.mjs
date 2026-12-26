import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MIRA_START_FRAME_URL,MIRA_END_FRAME_URL,MIRA_MASTER_REFERENCE_ID} from '../supabase/functions/_shared/mira-canonical-face.mjs';
import {assessMiraProviderBeforeSpend as assess} from '../supabase/functions/_shared/mira-preventive-quality-recovery.mjs';

const params={resolution:'1080p',duration:8,videoCount:1,aspectRatio:'9:16',generateAudio:false,mode:'lite',startFrameUrl:MIRA_START_FRAME_URL};
const call=p=>assess({model:'veo3-1',mode:'image2video',params:p,masterReferenceId:MIRA_MASTER_REFERENCE_ID});

test('the end-frame variant of the master crop is claimable; any other end frame is not',()=>{
 assert.equal(call({...params,endFrameUrl:MIRA_END_FRAME_URL}).code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
 assert.equal(call({...params,endFrameUrl:MIRA_END_FRAME_URL}).max_quote_credits,300);
 assert.notEqual(call({...params,endFrameUrl:'https://example.com/y.jpg'}).code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
});
test('the end frame differs from the start frame and ships as a 1080x1920 JPEG',()=>{
 assert.notEqual(MIRA_END_FRAME_URL,MIRA_START_FRAME_URL);
 const read=u=>readFileSync(new URL('..'+new URL(u).pathname,import.meta.url));
 const [a,b]=[read(MIRA_START_FRAME_URL),read(MIRA_END_FRAME_URL)];
 assert.notDeepEqual(a,b);
 const i=b.indexOf(Buffer.from([0xff,0xc0]));
 assert.deepEqual([b.readUInt16BE(i+7),b.readUInt16BE(i+5)],[1080,1920]);
});
