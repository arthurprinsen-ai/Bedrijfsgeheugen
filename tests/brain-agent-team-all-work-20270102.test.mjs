import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sql = read('supabase/migrations/20270102170000_agent_team_all_work_v1.sql');
const before = read('supabase/migrations/20270102151500_agent_task_learning_v1.sql');

test('no earlier requirement is dropped', () => {
  for (const code of before.match(/'AGENT_TASK_[A-Z_]+/g)) assert.ok(sql.includes(code), code);
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /e := coalesce\(OLD\.evidence,'\{\}'::jsonb\) \|\| e;/);
});

test('the limit is per registered agent, not per team', () => {
  assert.match(sql, /owner=NEW\.owner AND state IN \('OPEN','RUNNING'\)\)>=1/);
  assert.match(sql, /owner=NEW\.owner AND state=ANY\(c_active\)\)>=3/);
  assert.match(sql, /AGENT_TASK_UNKNOWN_AGENT/);
});

test('a result goes to another registered agent', () => {
  assert.match(sql, /AGENT_TASK_HANDOFF_REQUIRED/);
  assert.match(sql, /e->>'handoff_to' IS NOT DISTINCT FROM NEW\.owner/);
});

test('both overviews are private and nothing new is scheduled', () => {
  for (const view of ['powerhouse_agent_inbox_v1', 'powerhouse_agent_work_v1']) {
    assert.ok(sql.includes(`CREATE VIEW public.${view} WITH (security_invoker=true)`));
    assert.ok(sql.includes(`REVOKE ALL ON public.${view} FROM PUBLIC,anon,authenticated`));
  }
  assert.doesNotMatch(sql, /cron\.schedule|CREATE TABLE|net\.http_post/i);
});
