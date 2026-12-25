import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEnglishExpertiseRecommendation} from '../supabase/functions/_shared/personal-expertise-series-en.mjs';
import {personalFirstPersonSourceViolations} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';
import {normalizeRecommendationEvidence} from '../supabase/functions/_shared/recommendation-evidence-normalization.mjs';
import {planPersonalSourceTruthRecheck} from '../supabase/functions/_shared/held-personal-duplicate-rebootstrap.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const day='2026-12-25',id='f2a5205b-364a-4666-9860-37a9a8c94a9b';
const stored=()=>{const r=buildEnglishExpertiseRecommendation(day);return {...r,recommendation_id:id,evidence:JSON.stringify(r.evidence)};};
const input=()=>({
  runDate:day,now:'2026-12-25T10:27:00Z',capabilityConsumed:false,recommendation:stored(),
  decision:{channel:'linkedin_personal',decision:'publish',state:'blocked',delivery_ref:null,updated_at:'2026-12-25T07:28:12Z',
    delivery_evidence:{error:'PERSONAL_EDITORIAL_CONTRACT_FAILED',violations:['PERSONAL_ORIGINAL_SOURCE_TRUTH_FAILED'],
      personal_source_recommendation_id:id,provider_create_success:false,possible_provider_side_effect:false,republish_forbidden:false}},
  obligation:{channel:'linkedin_personal',status:'BLOCKED',external_id:null,evidence:{}}
});

test('replay 25 December: text-wrapped evidence fails the verifier, the same evidence as an object passes',()=>{
  const codes=personalFirstPersonSourceViolations(stored().evidence,day);
  for(const c of ['PERSONAL_USER_EXPERIENCE_NOT_VERIFIED','PERSONAL_USER_FACT_SOURCE_TOO_SHORT','PERSONAL_SOURCE_CONTENT_ID_REQUIRED'])assert.ok(codes.includes(c),c);
  assert.deepEqual(personalFirstPersonSourceViolations(normalizeRecommendationEvidence(stored()).evidence,day),[]);
});
test('unreadable or untrue evidence still fails',()=>{
  for(const evidence of ['not-json','[]','null'])
    assert.ok(personalFirstPersonSourceViolations(normalizeRecommendationEvidence({evidence}).evidence,day).length>0);
});
test('publisher judges the normalized row, the orchestrator writes text to jsonb once',()=>{
  const p=read('supabase/functions/powerhouse-social-publisher/index.ts');
  const check=p.slice(p.indexOf('async function verifyCurrentPersonalStorySource'),p.indexOf('function jsonObject('));
  assert.ok(check.indexOf('normalizeRecommendationEvidence(')>0);
  assert.ok(check.indexOf('normalizeRecommendationEvidence(')<check.indexOf('personalFirstPersonSourceViolations('));
  const o=read('supabase/functions/powerhouse-content-orchestrator/index.ts');
  assert.match(o,/JSON\.stringify\(normalizeJsonValue\(value\)\?\?null\),values,'text::jsonb'\)/);
});
test('the refused day is asked again only when the same source passes now',()=>{
  assert.equal(planPersonalSourceTruthRecheck(input()).eligible,true);
  const dateRow=input();dateRow.recommendation.run_date=new Date(day+'T00:00:00Z');
  assert.equal(planPersonalSourceTruthRecheck(dateRow).eligible,true);
  const bad=input();bad.recommendation.evidence='{}';
  assert.equal(planPersonalSourceTruthRecheck(bad).reason,'SOURCE_STILL_INVALID');
  const other=input();other.recommendation.recommendation_id='00000000-0000-0000-0000-000000000000';
  assert.equal(planPersonalSourceTruthRecheck(other).reason,'SOURCE_STILL_INVALID');
});
test('never after a possible send, within the hour, on another day or for another refusal',()=>{
  const deny=change=>{const x=input();change(x);assert.equal(planPersonalSourceTruthRecheck(x).eligible,false);};
  deny(x=>{x.capabilityConsumed=true;});
  deny(x=>{x.obligation.external_id='urn:li:share:1';});
  deny(x=>{x.decision.delivery_ref='urn:li:share:1';});
  deny(x=>{x.decision.delivery_evidence.possible_provider_side_effect=true;});
  deny(x=>{x.obligation.evidence.republish_forbidden=true;});
  deny(x=>{x.decision.updated_at='2026-12-25T10:00:00Z';});
  deny(x=>{x.now='2026-12-26T10:27:00Z';});
  deny(x=>{x.decision.delivery_evidence.violations=['PERSONAL_ENGLISH_GENERIC_HYPE'];});
});
test('the existing loop wakes the existing orchestrator',()=>{
  const l=read('supabase/functions/powerhouse-content-loop/index.ts');
  assert.match(l,/planPersonalSourceTruthRecheck\(\{/);
  assert.match(l,/if \([^\n]*retryablePersonalSourceTruth[^\n]*\{\n\s*const seeded = await invoke\([^\n]*'powerhouse-content-orchestrator'/);
});
