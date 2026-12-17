import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessMiraOriginalGenerationReceipt,MIRA_PINNABLE_MODELS,MIRA_ORIGINAL_MASTER_ID,MIRA_ORIGINAL_MASTER_URL,MIRA_ORIGINAL_PROJECT_ID} from '../supabase/functions/powerhouse-instagram-media-router/pin-generation-history.mjs';

const rec='d410e946-d2cc-4c8a-b3ca-0d11266020e0',scene='Mira scene';
const fixture=(model,mode='element2video')=>({runDate:'2026-12-16',localDate:'2026-12-16',postType:'reel',
 job:{id:'job1',publication_date:'2026-12-16',channel:'instagram',tenant_id:'canonical',required_provider:'openart',selected_provider:'openart',
  allowed_providers:['openart'],status:'CLAIMED',attempts:1,republish_forbidden:false,last_error:null,
  asset_manifest:{claimed_by:'w',claimed_at:'t',openart_project_id:MIRA_ORIGINAL_PROJECT_ID,daily_winner_recommendation_id:rec,recommendation_id:rec}},
 ob:{publication_date:'2026-12-16',status:'BLOCKED',evidence:{}},
 winner:{run_date:'2026-12-16',recommendation_id:rec},lineage:{run_date:'2026-12-16',state:'WINNER_FROZEN',winner_recommendation_id:rec},
 resolved:{kind:'approved_frozen_library_mapping',winner_recommendation_id:rec,problem:{id:'PH-P005',scene}},
 input:{recommendation_id:rec,scene,canonical_problem_id:'PH-P005',job_id:'job1',worker:'w',openart_project_id:MIRA_ORIGINAL_PROJECT_ID,
  openart_reference_id:MIRA_ORIGINAL_MASTER_ID,openart_reference_url:MIRA_ORIGINAL_MASTER_URL,model,mode,
  quoted_credits:280,openart_history_id:'yBkKFCkKOMEw3xFIRMje'}});

test('pin receipt accepts the claimed Kling test candidate and still refuses unknown models',()=>{
 assert.deepEqual([...MIRA_PINNABLE_MODELS],['wan3-0','kling-3-omni','veo3-1']);
 assert.equal(assessMiraOriginalGenerationReceipt(fixture('kling-3-omni')).ok,true);
 assert.equal(assessMiraOriginalGenerationReceipt(fixture('wan3-0')).ok,true);
 assert.equal(assessMiraOriginalGenerationReceipt(fixture('veo3-1')).code,'ORIGINAL_PROJECT_MASTER_MODEL_MISMATCH');
 assert.equal(assessMiraOriginalGenerationReceipt(fixture('veo3-1','image2video')).ok,true);
 assert.equal(assessMiraOriginalGenerationReceipt(fixture('kling-3-omni','image2video')).ok,false);
});
test('router records the real model in the manifest, not a hardcoded one',()=>{
 const src=readFileSync(new URL('../supabase/functions/powerhouse-instagram-media-router/index.ts',import.meta.url),'utf8');
 assert.ok(src.includes('openart_model:clean(input.model)'));
 assert.ok(!src.includes("openart_model:'wan3-0'"));
});
