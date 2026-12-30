import test from 'node:test';
import assert from 'node:assert/strict';
import {MIRA_CASES,miraCaption,miraProductionEvidence,selectMiraProblem,validateMiraCaptionForDelivery} from '../supabase/functions/_shared/mira-entrepreneur-caption.mjs';
import {buildMiraStartPosePrompt,checkMiraStartPosePrompt} from '../supabase/functions/_shared/mira-start-pose-brief.mjs';
const date='2026-12-31';
test('all future library captions express source-linked action in plain Dutch, never internal technical fields',()=>{
 for(const p of MIRA_CASES){
   const text=miraCaption(p,null,date);
   assert.doesNotMatch(text,/Bedrijfsgeheugen-portaal|›|PH-P\d|Let op:|\.dat\b/i,p.id);
   assert.ok(!text.includes(p.capability),p.id);
   assert.match(text,/Bedrijfsgeheugen/);
   assert.match(text,/Mira is een fictief AI-personage/);
   assert.ok(text.length<420,p.id);
 }
});
test('historical rejected captions remain exact past record but cannot pass future exact validation',()=>{
 const p=selectMiraProblem(date),e=miraProductionEvidence(p,date);
 const old=miraCaption(p),future=miraCaption(p,null,date);
 assert.notEqual(future,old);
 assert.equal(validateMiraCaptionForDelivery(date,future,e).ok,true);
 assert.equal(validateMiraCaptionForDelivery(date,old,e).ok,false);
 assert.equal(validateMiraCaptionForDelivery(date,future,{...e,portal_metric:'invented'}).ok,false);
});
test('new frozen library work fails closed before spend or publication until distinct verified start and visual evidence exist',async()=>{
 const {miraCreativeHoldRequired}=await import('../supabase/functions/_shared/mira-start-pose-brief.mjs');
 const library={kind:'approved_frozen_library_mapping'};
 assert.match(buildMiraStartPosePrompt(1),/lowers the coffee mug.*laptop/);
 assert.match(buildMiraStartPosePrompt(2),/lowers the coffee mug.*laptop/);
 assert.equal(miraCreativeHoldRequired('2026-12-30',library),false);
 assert.equal(miraCreativeHoldRequired('2026-12-31',library),true);
 assert.equal(miraCreativeHoldRequired('2026-12-31',{kind:'approved_source_led'}),false);
 for(const [i,p] of MIRA_CASES.slice(1,3).entries()){
  assert.equal(miraCreativeHoldRequired('2026-12-31',{...library,problem:p,prompt:buildMiraStartPosePrompt(i+1),hash:p.id}),true);
 }
});
test('future frozen path binds exact plain copy version to frozen source rather than date rotation',async()=>{
 const {resolveMiraFrozenWinner,miraResolvedCaption,miraResolvedEvidence,validateResolvedMiraCaptionForDelivery}=await import('../supabase/functions/_shared/mira-frozen-winner-contract.mjs');
 const id='fixture-winner',url='https://example.org/source',problem=MIRA_CASES.find(p=>p.id==='PH-P005');
 const resolved=resolveMiraFrozenWinner(date,{winner:{run_date:date,recommendation_id:id},lineage:{run_date:date,winner_recommendation_id:id,state:'WINNER_FROZEN',source_evidence:{source_hash:'a'.repeat(64),source_url:url}},recommendation:{recommendation_id:id,status:'accepted',evidence:{source_backed:true,source_url:url,source_title:'Fixture',approved_canonical_problem_id:problem.id,approved_mira_scene:problem.scene}},job:{asset_manifest:{daily_winner_recommendation_id:id}}});
 assert.equal(resolved.ok,true);
 const caption=miraResolvedCaption(resolved),ev=miraResolvedEvidence(resolved);
 assert.match(caption,/Je collega is vrij/);
 assert.equal(validateResolvedMiraCaptionForDelivery(date,caption,ev,resolved).ok,true);
 assert.equal(validateResolvedMiraCaptionForDelivery(date,miraCaption(problem),ev,resolved).ok,false);
 assert.equal(validateResolvedMiraCaptionForDelivery(date,caption,{...ev,mira_public_copy_contract:'old'},resolved).ok,false);
});
test('existing native endpoints hold before paid claim, asset promotion and dispatch',async()=>{
 const {readFileSync}=await import('node:fs');
 const router=readFileSync('supabase/functions/powerhouse-instagram-media-router/index.ts','utf8');
 const publisher=readFileSync('supabase/functions/powerhouse-social-publisher/index.ts','utf8');
 assert.match(router,/async function handleGenerationPreflight\(\)\{\s*if\(miraCreativeHoldRequired/);
 assert.match(router,/if\(action==='submit_asset'\)\{\s*if\(miraCreativeHoldRequired/);
 assert.ok(publisher.indexOf('const creativeHold=miraCreativeHoldRequired')<publisher.indexOf('await consumePublishCapability(db,capability,runDate,row.channel'));
 assert.match(publisher,/if\(creativeHold\|\|!verdict.ok/);
});
