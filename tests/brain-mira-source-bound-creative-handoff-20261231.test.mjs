import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {miraCreativeHoldRequired as newHold,buildMiraStartPosePrompt as newPrompt,buildMiraDistinctCreativeHandoff as build} from '../supabase/functions/_shared/mira-start-pose-brief.mjs';
const date='2026-12-31';
const scene={recommendation_id:'12345678-1234-1234-1234-123456789abc',problem_id:'PH-P007',scene:'Een klantwijziging wordt opnieuw in CRM, planning en finance ingevoerd.'};
const lineage={source_hash:'a'.repeat(64)};
const resolved={ok:true,kind:'approved_frozen_library_mapping',run_date:date,winner_recommendation_id:scene.recommendation_id,source_hash:lineage.source_hash,problem:{id:scene.problem_id,scene:scene.scene}};
const deny=x=>{assert.equal(x.may_claim,false);assert.equal(x.may_spend,false);assert.equal(x.may_publish,false);assert.equal(x.proof_verified,false);};
test('synthetic exact PH-P007 source, not invoice sorting',()=>{
 const r=build(date,resolved);
 assert.equal(r.state,'INDEPENDENT_DISTINCT_START_REVIEW_REQUIRED');
 assert.equal(r.exact_source_scene,scene.scene);assert.match(r.source_bound_review_brief,/CRM/);
 assert.equal(r.winner_recommendation_id,scene.recommendation_id);
 assert.equal(r.source_hash,lineage.source_hash);
 assert.deepEqual(r.prior_story_comparison_dates,['2026-12-28','2026-12-29','2026-12-30']);
 deny(r);
});
test('held route is still held even if caller supplies forged proof flags',()=>{
 const r={...resolved,proof_verified:true,approved:true,may_spend:true};
 assert.equal(newHold(date,r),true);deny(build(date,r));
});
for(const p of [{ok:false},{run_date:'2027-01-01'},{winner_recommendation_id:'other'},{source_hash:'bad'},{problem:{id:'PH-P007',scene:''}},{problem:{id:'PH-P099x',scene:'arbitrary'}}]){
 test('incomplete resolver source stays fail-closed '+JSON.stringify(p),()=>{
 const r=build(date,{...resolved,...p});assert.equal(r.state,'SOURCE_SCOPE_UNVERIFIED');deny(r);
 });
}
test('invalid calendar date stays fail closed',()=>{const r=build('2026-13-31',{...resolved,run_date:'2026-13-31'});assert.equal(r.state,'SOURCE_SCOPE_UNVERIFIED');deny(r);});
test('historical and approved source-led hold behavior untouched',()=>{
 for(const d of ['2026-12-30',date,'2027-01-01'])for(const kind of ['pre_freeze_legacy','approved_source_led','approved_frozen_library_mapping','unknown'])assert.equal(newHold(d,{kind}),d>=date&&kind==='approved_frozen_library_mapping');
 assert.equal(typeof newPrompt(1),'string');assert.equal(typeof newPrompt(2),'string');
});
test('year boundary previous-story dates remain exact',()=>{
 const d='2027-01-01';assert.deepEqual(build(d,{...resolved,run_date:d}).prior_story_comparison_dates,['2026-12-29','2026-12-30','2026-12-31']);
});
const file=async kind=>readFile(new URL('../supabase/functions/'+kind+'/index.ts',import.meta.url),'utf8');
test('original router integrates read-only exact-source handoff before all claim/provider work',async()=>{
 const actual=await file('powerhouse-instagram-media-router');
 const first=actual.indexOf('if(miraCreativeHoldRequired(runDate,winnerContract)){');
 assert.ok(first>0&&first<actual.indexOf('const config=assessMiraProviderBeforeSpend'));
 assert.ok(first<actual.indexOf("await db.rpc('powerhouse_claim_instagram_media_job"));
 assert.match(actual.slice(first,first+600),/ok:false,ready:false,error:'MIRA_DISTINCT_CREATIVE_PROOF_REQUIRED',creative_handoff:creativeHandoff/);
 const submit=actual.indexOf("if(action==='submit_asset'){");
 assert.match(actual.slice(submit,submit+400),/MIRA_DISTINCT_CREATIVE_PROOF_REQUIRED',creative_handoff:buildMiraDistinctCreativeHandoff/);
});
test('existing publisher retains independent source and final gate before provider action',async()=>{
 const actual=await file('powerhouse-social-publisher');
 assert.match(actual,/const creativeHold=miraCreativeHoldRequired\(runDate,independentResolved\);/);
 assert.match(actual,/if\(creativeHold\|\|!verdict.ok\|\|!mediaMatches\|\|!masterFaceOk\|\|!sourceConsistent\)/);
 assert.match(actual,/creativeHold\?\{mira_distinct_creative_handoff:creativeHandoff\}:\{\}/);
 assert.match(actual,/creativeHold\?\(creativeHandoff\?\.next_action\|\|'Existing independent source-bound creative proof required\.'\)/);
});
