import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessMiraProviderBeforeSpend,MIRA_WAN27_PROVIDER_OBSERVATION,MIRA_MODEL_FACE_EVIDENCE,MIRA_FACE_GATE_MIN} from '../supabase/functions/_shared/mira-preventive-quality-recovery.mjs';

const masterReferenceId='Yjqu4D7v76HABNPmQPj1';
const wan={model:'wan2-7',mode:'image2video',masterReferenceId,
 params:{resolution:'1080p',duration:8,videoCount:1}};
test('real Wan 2.7 original-master 1080p output cannot satisfy native 1080x1920 silent Reel',()=>{
 const d=assessMiraProviderBeforeSpend(wan);
 assert.equal(d.ok,false);
 assert.equal(d.code,'MIRA_WAN27_IMAGE_RATIO_NOT_EXACT_REEL');
 assert.equal(d.actual_media_verified,false);
 assert.equal(d.approved_for_publish,false);
 assert.equal(d.observed.history_id,'4y4xrXvVDidv9gUDQZea');
 assert.equal(d.observed.actual_width,1292);
 assert.equal(d.observed.actual_height,1604);
 assert.equal(d.observed.actual_has_audio,true);
 assert.equal(MIRA_WAN27_PROVIDER_OBSERVATION.requested_resolution,'1080p');
});
test('even adding a caller invented aspectRatio/audio argument cannot override absent Wan image2video capability',()=>{
 for(const params of [
  {...wan.params,aspectRatio:'9:16'},
  {...wan.params,aspectRatio:'9:16',generateAudio:false},
  {...wan.params,width:1080,height:1920,hasAudio:false}
 ]){
  const d=assessMiraProviderBeforeSpend({...wan,params});
  assert.equal(d.ok,false);
  assert.equal(d.code,'MIRA_WAN27_IMAGE_RATIO_NOT_EXACT_REEL');
 }
});
test('wrong master, budget-abusing batch, and unsupported free-text mode fail closed',()=>{
 assert.equal(assessMiraProviderBeforeSpend({...wan,masterReferenceId:'wrong'}).ok,false);
 assert.equal(assessMiraProviderBeforeSpend({...wan,mode:'text2video'}).ok,false);
 assert.equal(assessMiraProviderBeforeSpend({...wan,params:{...wan.params,videoCount:6}}).ok,false);
 assert.equal(assessMiraProviderBeforeSpend({...wan,params:{...wan.params,duration:10}}).ok,false);
});
test('unproven models are NOT deemed compatible just because user asks for 1080p',()=>{
 const d=assessMiraProviderBeforeSpend({...wan,model:'unknown-model',params:{...wan.params,aspectRatio:'9:16'}});
 assert.equal(d.ok,false);
 assert.equal(d.code,'MIRA_PROVIDER_OUTPUT_CONTRACT_UNPROVEN');
});
test('Veo 3.1 recorded best 0.900 meets the 0.90 gate: format controls only, never publish approval',()=>{
 const v=assessMiraProviderBeforeSpend({...wan,model:'veo3-1',params:{...wan.params,aspectRatio:'9:16',generateAudio:false}});
 assert.equal(v.ok,true);
 assert.equal(v.code,'FORMAT_CONTROLS_PROVEN_ONLY');
 assert.equal(v.approved_for_publish,false);
 assert.equal(v.actual_media_verified,false);
 assert.equal(v.requires_identity_and_motion_proofs,true);
});
test('Wan 3.0 element2video is no longer face-evidence blocked at 0.92 >= 0.90, but stays a 640-credit test quote and never approves publication',()=>{
 const model={model:'wan3-0',mode:'element2video',masterReferenceId,
   params:{resolution:'1080p',duration:8,videoCount:1,aspectRatio:'9:16',audio:false,mode:'standard'}};
 const evaluated=assessMiraProviderBeforeSpend(model);
 assert.equal(evaluated.ok,true);
 assert.equal(evaluated.code,'PROVIDER_MODEL_CONTROLS_PRESENT_TEST_ONLY');
 assert.equal(evaluated.max_quote_credits,640);
 assert.equal(evaluated.approved_for_publish,false);
 assert.equal(evaluated.actual_media_verified,false);
 assert.equal(MIRA_FACE_GATE_MIN,0.90);
});

test('original router exposes read-only authorized generation_preflight BEFORE submit_asset',()=>{
 const s=readFileSync(new URL('../supabase/functions/powerhouse-instagram-media-router/index.ts',import.meta.url),'utf8');
 const pre=s.indexOf("if(action==='generation_preflight')");
 const submit=s.indexOf("if(action==='submit_asset')",pre);
 assert.ok(pre>0&&submit>pre);
 assert.match(s,/assessMiraProviderBeforeSpend\(\{/);
 assert.match(s,/const eligible=config\.ok&&\(derivedInput===null\|\|derivedInput\.ok===true\)/);
 assert.match(s,/eligible\?200:422/);
 assert.match(s,/MIRA_FROZEN_REEL_PRODUCER_AUTHORITY_REQUIRED/);
 assert.match(s,/A passing output-config or derived-input check is NOT final visual proof/);
});

test('veo3-1 passes the 0.90 evidence check but only as format-controls; caller cannot assert evidence and the master stays fixed',()=>{
 const base={model:'veo3-1',mode:'element2video',masterReferenceId,params:{resolution:'1080p',duration:8,videoCount:1,aspectRatio:'9:16',generateAudio:false}};
 for(const mode of ['element2video','image2video']){
  const v=assessMiraProviderBeforeSpend({...base,mode});
  assert.equal(v.ok,true);
  assert.equal(v.code,'FORMAT_CONTROLS_PROVEN_ONLY');
  assert.equal(v.approved_for_publish,false);
 }
 assert.equal(assessMiraProviderBeforeSpend({...base,masterReferenceId:'other'}).ok,false);
 assert.equal(MIRA_FACE_GATE_MIN,0.90);
});
