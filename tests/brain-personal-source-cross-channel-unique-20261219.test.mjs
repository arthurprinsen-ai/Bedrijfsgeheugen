import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sql=fs.readFileSync(new URL('../supabase/migrations/20261219100000_personal_source_cross_channel_unique_v2.sql',import.meta.url),'utf8');

test('producer refuses a source or topic already used by any channel in recent artifacts',()=>{
  assert.match(sql,/FROM public\.powerhouse_content_artifacts a/);
  assert.match(sql,/a\.run_date >= p_date - 14/);
  assert.match(sql,/a\.status IN \('published','content_ready'\)/);
  assert.match(sql,/focus_keyword/);
  assert.doesNotMatch(sql,/a\.channel\s*=\s*'linkedin_personal'/,'the check must not be limited to the personal channel');
});

test('producer builds a runner-up on a different topic so one rejection cannot empty the day',()=>{
  assert.match(sql,/DISTINCT ON \(s\.topic_key\)/);
  assert.match(sql,/LIMIT 2/);
  assert.match(sql,/CASE WHEN v_rank = 1 THEN 90 ELSE 85 END/);
});

test('class, gates and Sunday rule are unchanged',()=>{
  assert.match(sql,/extract\(dow FROM p_date\) <> 0/);
  assert.match(sql,/personal_external_perspective_verified/);
  assert.match(sql,/'user-standing-decision:2026-12-16:personal-friction-external-sources'/);
  assert.doesNotMatch(sql,/is_verified_user_founder\s*:?=\s*true/);
});

test('a generic social host never blocks every post',()=>{
  for(const h of ['linkedin','instagram','youtube'])assert.ok(sql.includes(`'${h}'`),h);
});

test('migration is recorded in the lock after production readback', () => {
  const lock = JSON.parse(fs.readFileSync(new URL('../supabase/migration-history.lock.json', import.meta.url), 'utf8'));
  assert.ok(lock.applied.some((m) => m.name === 'personal_source_cross_channel_unique_v2' && m.version === '20261219100000'));
});
