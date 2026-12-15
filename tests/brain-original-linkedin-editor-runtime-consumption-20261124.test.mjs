import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {originalLinkedInSourceAngles,prepareOriginalLinkedInEditorialDecision} from '../supabase/functions/_shared/linkedin-editorial-strategy.mjs';
import {chooseCompanyEditorialWindow} from '../supabase/functions/_shared/linkedin-company-editorial-window.mjs';
import {arbitrateOriginalEditorialExperiment} from '../supabase/functions/_shared/measured-next-post-challenger.mjs';
const source=readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url),'utf8');
test('original runtime invokes shared selector after existing arbitration with explicit own tenant and exact obligation readback',()=>{
 assert.ok(source.indexOf('const editorialExperiment=arbitrateOriginalEditorialExperiment(')<source.indexOf('originalEditorialDecision=prepareOriginalLinkedInEditorialDecision('));
 assert.ok(source.includes(".eq('tenant_id',tenant).eq('platform','linkedin').eq('channel_kind',channel)"));
 assert.ok(source.includes(".eq('channel',channel).in('external_id',ids).not('live_proven_at','is',null)"));
 assert.ok(source.includes("original_editorial_strategy:originalEditorialBrief"));
 assert.ok(source.includes("receipt_state:originalEditorialBrief?'DRAFT_CONTEXT_ONLY':'NO_NEW_EDITORIAL_SELECTION'"));
 assert.ok(source.includes("draft_body_sha256:await digest(bodyText),learningApplied:false,authorizesPublication:false"));
});
test('existing source gates permit only compatible angles; no invented first-person story, no commercial cross-channel',()=>{
 assert.deepEqual(originalLinkedInSourceAngles({channel:'linkedin_personal',verified:false,builder:true}),[]);
 assert.deepEqual(originalLinkedInSourceAngles({channel:'linkedin_personal',verified:true,founderPerspective:true}),['thought_leadership','kennisdeling','opinie']);
 assert.deepEqual(originalLinkedInSourceAngles({channel:'linkedin_personal',verified:true,evidence:{personal_truth_verified:true}}),[]);
 assert.deepEqual(originalLinkedInSourceAngles({channel:'linkedin_company',verified:true}),['herkenning','educatie']);
 assert.deepEqual(originalLinkedInSourceAngles({channel:'instagram_company',verified:true}),[]);
});
test('active experiment defers new pillar/format and no source never confers publication',()=>{
 const source={channel:'linkedin_company',verified:true,sourceId:'id',sourceRevision:'rev',eligiblePillars:['educatie'],eligibleFormats:['tekstpost']};
 const input={channel:'linkedin_company',runDate:'2026-11-24',source,at:'2026-11-24T12:00:00Z'};
 assert.equal(prepareOriginalLinkedInEditorialDecision({...input,experimentOwner:'ORIGINAL_LINKEDIN_LOOP'}).selection.pillar,null);
 const draft=prepareOriginalLinkedInEditorialDecision({...input,experimentOwner:'NO_NEW_EXPERIMENT'});
 assert.equal(draft.selection.format,'tekstpost');assert.equal(draft.learningApplied,false);assert.equal(draft.authorizesPublication,false);
});

test('a company image fits between experiments without closing or replacing a still-active hook test',async()=>{
 const runDate='2026-12-07';
 const card={source_id:'verified-company-source',media_sha256:'a'.repeat(64)};
 const active={experiment_id:'current-hook',dimensie:'hook_type',instructie:'Test één openingszin.'};
 let current=active;
 let reserved=null;
 let legacyCalls=0;
 let evaluations=0;
 const sql={begin:async work=>work({unsafe:async(query,args)=>{
  if(query.includes('for update'))return [{state:'decided',decision:'publish',reserved}];
  if(query.includes('bg_social_lus_beoordelen')){evaluations++;return [{result:[]}];}
  if(query.includes('from public.social_experiments'))return current?[current]:[];
  if(query.includes('bg_social_lus_cyclus')){legacyCalls++;return [{result:{state:'NIEUW_EXPERIMENT'}}];}
  if(query.includes('update public.powerhouse_channel_decisions')){
   assert.equal(args[0],runDate);
   reserved=JSON.parse(args[1]);
   return [];
  }
  assert.fail('Unexpected SQL: '+query);
 }})};
 assert.equal((await chooseCompanyEditorialWindow(sql,runDate,card)).experiment_id,'current-hook');
 assert.equal(reserved,null);
 current=null;
 assert.equal((await chooseCompanyEditorialWindow(sql,runDate,card)).state,'EDITORIAL_IMAGE_WINDOW');
 assert.deepEqual(reserved,card);
 assert.equal((await chooseCompanyEditorialWindow(sql,runDate,card)).state,'EDITORIAL_IMAGE_WINDOW');
 assert.equal((await chooseCompanyEditorialWindow(sql,runDate,null)).state,'SOURCE_UNAVAILABLE');
 assert.equal((await chooseCompanyEditorialWindow(sql,runDate,{...card,source_id:'different'})).state,'SOURCE_UNAVAILABLE');
 assert.equal(legacyCalls,0);
 assert.equal(evaluations,2);
 reserved=null;
 assert.equal((await chooseCompanyEditorialWindow(sql,runDate,null)).state,'NIEUW_EXPERIMENT');
 assert.equal(legacyCalls,1);
});

test('a company image assignment suppresses extra copy treatments without claiming a measured effect',()=>{
 const result=arbitrateOriginalEditorialExperiment({
  channel:'linkedin_company',linkedinLoop:{state:'EDITORIAL_IMAGE_WINDOW'},
  measured:{state:'ELIGIBLE_BOUNDED_NEXT_POST_TEST',proposed_test:'opening'},
  creative:{state:'ONE_REVERSIBLE_DAILY_COPY_HYPOTHESIS',single_change:'ending'}
 });
 assert.equal(result.owner,'NO_NEW_EXPERIMENT');
 assert.equal(result.measured.proposed_test,null);
 assert.equal(result.creative.single_change,null);
 assert.equal(result.max_distinct_experimental_copy_changes,0);
 assert.equal(result.causal_effect_proven,false);
 assert.match(source,/companyImageWindow\?'ORIGINAL_COMPANY_IMAGE_FORMAT':editorialExperiment.owner/);
});
