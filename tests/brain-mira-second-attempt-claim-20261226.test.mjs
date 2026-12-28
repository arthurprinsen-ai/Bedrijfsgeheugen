import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessMiraOriginalGenerationReceipt} from '../supabase/functions/powerhouse-instagram-media-router/pin-generation-history.mjs';

const sql=readFileSync('supabase/migrations/20261226150000_mira_second_generation_attempt_claim_v1.sql','utf8').replace(/--.*$/gm,'');
const router=readFileSync('supabase/functions/powerhouse-instagram-media-router/index.ts','utf8');

test('retry claim RPC: exact job, one rejected attempt, 500 credit day cap, service role only',()=>{
  assert.match(sql,/p_worker IS DISTINCT FROM 'powerhouse-daily-publisher-openart-original'/);
  assert.match(sql,/j\.status='WAITING_PROOF' AND j\.attempts=1/);
  assert.match(sql,/VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH\|MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED\|MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH/);
  assert.match(sql,/retry_generation_used.*<>'true'/);
  assert.match(sql,/v_prior\+p_quote>500/);
  assert.match(sql,/attempts=2/);
  assert.match(sql,/REVOKE ALL ON FUNCTION[^;]*FROM PUBLIC, anon, authenticated/);
  assert.match(sql,/GRANT EXECUTE ON FUNCTION[^;]*TO service_role/);
  assert.doesNotMatch(sql,/status='LIVE_PROVEN'|external_id\s*=/);
});
test('router: retry claim only for rejected first attempt within the cap; face floor is the 28 Dec owner decision',()=>{
  assert.match(router,/retryClaim=frozenLibraryRecovery&&Number\(job\?\.attempts\)===1/);
  assert.match(router,/quoted_credits\)\+quote<=500/);
  assert.match(router,/powerhouse_claim_instagram_media_job_retry_v1/);
  // The obligation carries the rejection error after the first take, not MEDIA_ASSET_REQUIRED.
  assert.match(router,/retryClaim&&\/\^\(\?:VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH/);
  assert.match(router,/eq\('attempts',Number\(job\.attempts\)\)/);
  const face=readFileSync('supabase/functions/_shared/mira-canonical-face.mjs','utf8');
  assert.match(face,/MIRA_IDENTITY_MIN_CONFIDENCE\s*=\s*0\.80\b/);
  assert.doesNotMatch(face,/MIRA_IDENTITY_MIN_CONFIDENCE\s*=\s*0\.[0-7]\d*\b/);
});
const base=()=>({runDate:'2026-12-26',localDate:'2026-12-26',postType:'reel',
  winner:{run_date:'2026-12-26',recommendation_id:'w1'},lineage:{run_date:'2026-12-26',state:'WINNER_FROZEN',winner_recommendation_id:'w1'},
  resolved:{kind:'approved_frozen_library_mapping',winner_recommendation_id:'w1',problem:{id:'PH-P007',scene:'s'}},
  ob:{publication_date:'2026-12-26',status:'BLOCKED',evidence:{}},
  input:{recommendation_id:'w1',scene:'s',canonical_problem_id:'PH-P007',job_id:'j1',worker:'powerhouse-daily-publisher-openart-original',
    openart_project_id:'rUF5anXD47gVokckYjf9',openart_reference_id:'Yjqu4D7v76HABNPmQPj1',
    openart_reference_url:'https://cdn.openart.ai/openart-ai/production/2026-09/create-image/WZvuT1BzGx566fWaFo8F/image_1790665568080_41c2e10a_1790665568142_c6e526dd.jpg',
    model:'veo3-1',mode:'image2video',quoted_credits:240,openart_history_id:'NEWHISTORY12345'},
  job:{id:'j1',publication_date:'2026-12-26',channel:'instagram',tenant_id:'canonical',required_provider:'openart',selected_provider:'openart',
    allowed_providers:['openart'],status:'CLAIMED',attempts:2,last_error:null,
    asset_manifest:{daily_winner_recommendation_id:'w1',recommendation_id:'w1',claimed_by:'powerhouse-daily-publisher-openart-original',claimed_at:'x',
      openart_project_id:'rUF5anXD47gVokckYjf9',retry_generation_used:true}}});
test('pin accepts a second claimed attempt only when the retry marker is set',()=>{
  assert.equal(assessMiraOriginalGenerationReceipt(base()).ok,true);
  const noMarker=base();delete noMarker.job.asset_manifest.retry_generation_used;
  assert.equal(assessMiraOriginalGenerationReceipt(noMarker).code,'ORIGINAL_UNCLAIMED_OR_ALREADY_SPENT_JOB');
  const third=base();third.job.attempts=3;
  assert.equal(assessMiraOriginalGenerationReceipt(third).ok,false);
});
