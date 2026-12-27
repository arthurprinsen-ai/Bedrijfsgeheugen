import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const migration=await read('supabase/migrations/20261227223000_social_loop_judgeable_experiments_v1.sql');
const base=await read('supabase/migrations/20261207110000_linkedin_personal_brief_policy_alignment.sql');
const judge=await read('supabase/migrations/20261124063938_original_social_analyst_variant_rotation_and_proof.sql');
const oldText=migration.match(/\$o\$([\s\S]*?)\$o\$/)[1],newText=migration.match(/\$n\$([\s\S]*?)\$n\$/)[1];
const patched=base.replace(oldText,()=>newText);

test('the patch matches the current definition once and stops on another base or a second run',()=>{
  assert.equal(base.split(oldText).length-1,1);
  assert.match(migration,/position\('BASISLIJN_ONVOLDOENDE' in v_def\)>0/);
  assert.match(migration,/SOCIAL_LOOP_PATCH_BASE_CHANGED/);
});

test('the check comes after a running experiment is returned and before a new one is written',()=>{
  const running=patched.indexOf("'EXPERIMENT_LOOPT'"),personal=patched.indexOf("'ALLEEN_OBSERVATIE'"),
    baseline=patched.indexOf("'BASISLIJN_ONVOLDOENDE'"),insert=patched.indexOf('insert into public.social_experiments');
  assert.ok(running>0&&running<personal&&personal<baseline&&baseline<insert);
});

test('the start minimum equals the minimum of the judge',()=>{
  const start=Number(newText.match(/'gemeten_impressies'\)::int,0\) < (\d+)/)[1]);
  const floor=Number(judge.match(/greatest\(coalesce\(e\.min_steekproef, 4\),(\d+)\)/)[1]);
  assert.equal(start,floor);
  assert.match(judge,/v_basis > 0/);assert.match(newText,/coalesce\(v_med_imp,0\) <= 0/);
});

test('personal observation stays available and the writer still gets no personal variant',async()=>{
  assert.match(newText,/'ALLEEN_OBSERVATIE'[\s\S]*'personal_observational_analysis', v_personal_analysis/);
  const orchestrator=await read('supabase/functions/powerhouse-content-orchestrator/index.ts');
  // When the writer starts applying a personal variant, this rule must be reviewed.
  assert.match(orchestrator,/const linkedinLoopGuide=pending\.channel==='linkedin_company'&&/);
});

test('nothing is granted, rewritten or loosened',()=>{
  assert.match(migration,/revoke all on function public\.bg_social_lus_cyclus\(text,date\) from public,anon,authenticated/);
  assert.doesNotMatch(migration,/\b(update|delete from|insert into)\b/i);
  assert.doesNotMatch(migration,/bg_social_lus_beoordelen/);
});
