import test from 'node:test';
import assert from 'node:assert/strict';
import {assessMiraProviderBeforeSpend,MIRA_MODEL_FACE_EVIDENCE,MIRA_FACE_GATE_MIN} from '../supabase/functions/_shared/mira-preventive-quality-recovery.mjs';

const masterReferenceId='Yjqu4D7v76HABNPmQPj1';
const kling={model:'kling-3-omni',mode:'element2video',masterReferenceId,
 params:{resolution:'pro',duration:8,videoCount:1,aspectRatio:'9:16',generateSound:false}};

test('Kling 3 Omni element2video with native reel controls is allowed as ONE test candidate only',()=>{
 const d=assessMiraProviderBeforeSpend(kling);
 assert.equal(d.ok,true);
 assert.equal(d.code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
 assert.equal(d.max_quote_credits,300);
 assert.equal(d.approved_for_publish,false);
 assert.equal(d.actual_media_verified,false);
 assert.equal(d.one_exclusive_source_locked_candidate_only,true);
});
test('Kling needs mute, 9:16, pro tier and the original master',()=>{
 for(const params of [
  {...kling.params,generateSound:true},
  {...kling.params,aspectRatio:'16:9'},
  {...kling.params,resolution:'std'},
  {...kling.params,duration:5}
 ]){
  assert.equal(assessMiraProviderBeforeSpend({...kling,params}).ok,false);
 }
 assert.equal(assessMiraProviderBeforeSpend({...kling,masterReferenceId:'other'}).code,'MIRA_ORIGINAL_MASTER_REQUIRED');
});
test("'pro' is only accepted for Kling; Veo and Wan stay refused by their recorded face evidence",()=>{
 const wan=assessMiraProviderBeforeSpend({model:'wan3-0',mode:'element2video',masterReferenceId,
  params:{resolution:'pro',duration:8,videoCount:1,aspectRatio:'9:16',audio:false}});
 assert.equal(wan.ok,false);
 const veo=assessMiraProviderBeforeSpend({model:'veo3-1',mode:'element2video',masterReferenceId,
  params:{resolution:'1080p',duration:8,videoCount:1,aspectRatio:'9:16',generateAudio:false}});
 assert.equal(veo.code,'MIRA_MODEL_FACE_GATE_FAILED_BEFORE');
 assert.equal(MIRA_FACE_GATE_MIN,0.94);
 assert.ok(MIRA_MODEL_FACE_EVIDENCE.every(r=>r.best_face_score<0.94));
});
