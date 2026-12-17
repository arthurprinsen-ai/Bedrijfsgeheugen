import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {personalEditorialViolations} from '../supabase/functions/_shared/personal-linkedin-editorial-contract.mjs';
import {PERSONAL_EXTERNAL_PERSPECTIVE_POLICY,PERSONAL_EXTERNAL_STANDING_DECISION} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';

const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const evidence=()=>({
  personal_external_perspective_verified:true,personal_external_perspective_policy:PERSONAL_EXTERNAL_PERSPECTIVE_POLICY,
  own_experience_claims_allowed:false,source_kind:'verified_external_source',source_backed:true,business_topic:true,
  personal_life_topic:false,corporate_voice:false,company_page_interchangeable:false,forced_business_moral:false,
  content_id:'external-source-personal:abc',external_source_url:'https://example.nl/a',
  external_source_checked_at:'2026-12-17T05:00:00Z',source_text:'Bedrijven maken factuurfouten en klanten betalen later. '.repeat(6),
  source_lineage:[PERSONAL_EXTERNAL_STANDING_DECISION,'external-source:https://example.nl/a'],
});
const copy='Ik vind dat een factuurfout geen bijzaak is voor een ondernemer. Controleer elke vrijdag de vijf oudste openstaande facturen voordat je een klant aanmaant.';
const codes=list=>list.map(x=>x.code);

test('verified external source copy is not rejected for being about business',()=>{
  assert.ok(!codes(personalEditorialViolations(copy,evidence())).includes('PERSONAL_EDITORIAL_PREPUBLISH_BUSINESS_SIGNAL'));
});
test('the same business copy stays blocked without the verified class',()=>{
  const broken={...evidence(),personal_external_perspective_verified:false};
  assert.ok(codes(personalEditorialViolations(copy,broken)).includes('PERSONAL_EDITORIAL_PREPUBLISH_BUSINESS_SIGNAL'));
});
test('orchestrator and independent reviewer know the class',()=>{
  const orchestrator=read('supabase/functions/powerhouse-content-orchestrator/index.ts');
  assert.match(orchestrator,/isVerifiedPersonalFounderPerspective\(evidence\)\|\|evidence\?\.personal_external_perspective_verified===true/);
  assert.match(orchestrator,/Ik vind of Ik kies/);
  const reviewer=read('supabase/functions/bg-pre-publish-review/index.ts');
  assert.match(reviewer,/const externalPerspectiveMode = !builderMode && !founderPerspectiveMode && isVerifiedPersonalExternalSourcePerspective\(body\);/);
  assert.match(reviewer,/EXTERNAL_PERSPECTIVE_SALES_PITCH_BLOCKED/);
});
test('both publication triggers keep the independent final review for the class',()=>{
  const sql=read('supabase/migrations/20261217080000_personal_external_source_publication_gates_v1.sql');
  assert.equal((sql.match(/independent_final_review_verified'+='true'/g)||[]).length,2);
  assert.equal((sql.match(/reviewed_text_hash'+=encode\(sha256/g)||[]).length,2);
  assert.match(sql,/PERSONAL_EXTERNAL_ARTIFACT_GATE_ANCHOR_MISSING/);
  assert.match(sql,/PERSONAL_EXTERNAL_OBLIGATION_GATE_ANCHOR_MISSING/);
});
test('the applied migration is recorded once in the lock',()=>{
  const lock=JSON.parse(read('supabase/migration-history.lock.json'));
  assert.equal(lock.applied.filter(r=>r.version==='20261217080000').length,1);
});
test('the publisher precheck accepts only the verified external class',()=>{
  const publisher=read('supabase/functions/powerhouse-social-publisher/index.ts');
  assert.match(publisher,/const externalMode = isVerifiedPersonalExternalSourcePerspective\(evidence\);/);
  assert.match(publisher,/!builderMode && !externalMode\)/);
});
