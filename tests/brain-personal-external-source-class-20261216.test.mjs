import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  isVerifiedPersonalExternalSourcePerspective, personalFirstPersonSourceViolations,
  personalFirstPersonCopyViolations, PERSONAL_EXTERNAL_PERSPECTIVE_POLICY, PERSONAL_EXTERNAL_STANDING_DECISION,
} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';

const text='Bedrijven maken factuurfouten en klanten betalen daardoor later. '.repeat(5);
const base=()=>({
  personal_external_perspective_verified:true,personal_external_perspective_policy:PERSONAL_EXTERNAL_PERSPECTIVE_POLICY,
  own_experience_claims_allowed:false,source_kind:'verified_external_source',source_backed:true,business_topic:true,
  personal_life_topic:false,corporate_voice:false,company_page_interchangeable:false,forced_business_moral:false,
  identity_contract:'arthur-personal-linkedin-identity-v4',identity_gate_version:'channel-identity-hard-gate-v3',
  content_id:'external-source-personal:abc',external_source_url:'https://example.nl/a',
  external_source_checked_at:'2026-12-16T10:00:00Z',source_text:text,
  source_lineage:[PERSONAL_EXTERNAL_STANDING_DECISION,'external-source:https://example.nl/a','radar-signal:abc'],
});
const day='2026-12-17';

test('verified external source class passes the source gate',()=>{
  assert.equal(isVerifiedPersonalExternalSourcePerspective(base()),true);
  assert.deepEqual(personalFirstPersonSourceViolations(base(),day),[]);
});
test('class fails closed without any one of its proofs',()=>{
  for(const mut of [e=>{e.source_lineage=['external-source:https://example.nl/a'];},
    e=>{e.external_source_url='http://example.nl/a';},e=>{e.external_source_checked_at='n/a';},
    e=>{e.source_text='kort';},e=>{e.own_experience_claims_allowed=true;},
    e=>{e.source_text=text+'...';},e=>{e.public_theme_source_verified=true;},e=>{e.business_topic=false;}]){
    const e=base();mut(e);
    assert.equal(isVerifiedPersonalExternalSourcePerspective(e),false);
    assert.ok(personalFirstPersonSourceViolations(e,day).length>0);
  }
});
test('Sunday permits only verified external perspective from Dec 20, generated lineage stays blocked',()=>{
  for(const date of ['2026-12-20','2026-12-27','2027-01-03']){
    assert.deepEqual(personalFirstPersonSourceViolations(base(),date),[]);
    for(const override of [{source_lineage:[]},{own_experience_claims_allowed:true},{ai_native_builder_story_verified:true},{external_source_url:''}]){
      assert.ok(personalFirstPersonSourceViolations({...base(),...override},date).length);
    }
    assert.ok(personalFirstPersonCopyViolations('Ik sprak gisteren met ondernemers over hun factuurfouten.',base(),date).length);
  }
  for(const date of ['2026-12-13','2026-12-32','2027-02-29','']){
    assert.ok(personalFirstPersonSourceViolations(base(),date).includes('PERSONAL_SUNDAY_OR_INVALID_DATE'));
  }
  const e=base();e.source_lineage.push('powerhouse_content_artifacts:x');
  assert.ok(personalFirstPersonSourceViolations(e,"2026-12-20").includes('PERSONAL_GENERATED_OR_PUBLIC_ARTICLE_SOURCE_FORBIDDEN'));
});
test('a standing decision alone never unlocks a user-fact claim class',()=>{
  const e=base();e.personal_external_perspective_verified=false;
  assert.ok(personalFirstPersonSourceViolations(e,day).includes('PERSONAL_USER_AUTHORED_PROVENANCE_REQUIRED'));
});
test('copy: own stance passes, lived experience claims fail',()=>{
  const ok='Ik vind dat een factuurfout geen bijzaak is. Ik ben er stellig over: wie zijn facturen niet controleert, was te laat met geld. Mijn aanpak: controleer elke vrijdag de vijf oudste openstaande posten.';
  assert.deepEqual(personalFirstPersonCopyViolations(ok,base(),day),[]);
  for(const bad of ['Ik zie bij mijn klanten steeds weer factuurfouten. Ik heb dit vaak gezien en ben er stellig over.',
    'Ik sprak vorige week een ondernemer die dit had. Ik heb er een mening over en ben er stellig over.']){
    assert.ok(personalFirstPersonCopyViolations(bad,base(),day).length>0);
  }
});
test('migration adds a separate class and does not touch user-fact classes',()=>{
  const sql=fs.readFileSync(new URL('../supabase/migrations/20261216150000_personal_external_source_class_v1.sql',import.meta.url),'utf8');
  assert.match(sql,/is_verified_external_source/);
  assert.match(sql,/AND NOT c\.is_verified_external_source/);
  assert.match(sql,/powerhouse_mira_problem_signals_v1/);
  assert.match(sql,/extract\(dow FROM p_date\) <> 0/);
  // user-fact lineage regex and forbidden-lineage regex of the older classes remain
  assert.match(sql,/current-chat:user-fact\|chat-history:user-fact/);
  assert.match(sql,/powerhouse_content_artifacts:\|powerhouse_mira_problem_signals_v1:\|bg_externe_signalen:/);
});
test('migration is in the lock after production readback',()=>{
  const lock=JSON.parse(fs.readFileSync(new URL('../supabase/migration-history.lock.json',import.meta.url),'utf8'));
  assert.ok(JSON.stringify(lock).includes('"20261216150000"'));
});

test('Sunday external source migration has one matching production record and SQL source',()=>{
  const lock=JSON.parse(fs.readFileSync(new URL('../supabase/migration-history.lock.json',import.meta.url),'utf8'));
  const version='20261220101500', name='personal_sunday_external';
  assert.deepEqual(lock.applied.filter(row=>row.version===version),[{version,name}]);
  const source=fs.readFileSync(new URL('../supabase/migrations/'+version+'_'+name+'.sql',import.meta.url),'utf8');
  assert.match(source,/powerhouse_materialize_source_backed_channel_candidates_v2/);
  assert.match(source,/p_date >= DATE ''2026-12-20''/);
});
