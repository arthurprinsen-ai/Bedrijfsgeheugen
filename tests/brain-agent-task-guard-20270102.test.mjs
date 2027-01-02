import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../supabase/migrations/20270102142500_agent_task_guard_v1.sql', import.meta.url), 'utf8');

test('the guard only touches agent tasks and adds no queue or scheduler', () => {
  assert.match(sql, /WHEN \(NEW\.obligation_type='AGENT_TASK'\)/);
  assert.doesNotMatch(sql, /cron\.schedule|CREATE TABLE|net\.http_post/i);
});

test('a fourth open task is refused under one lock', () => {
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, />=3 THEN[\s\S]*AGENT_TASK_LIMIT_REACHED/);
});

test('closing needs live proof, an outcome and a checker who did not build it', () => {
  for (const code of ['AGENT_TASK_LIVE_PROOF_REQUIRED', 'AGENT_TASK_MUST_BE_READY_FIRST', 'AGENT_TASK_INDEPENDENT_CHECK_REQUIRED', 'AGENT_TASK_OUTCOME_REQUIRED', 'AGENT_TASK_REASON_REQUIRED']) {
    assert.ok(sql.includes(code), code);
  }
  assert.match(sql, /e->>'verified_by'=e->>'built_by'/);
});

test('the overview is not readable by visitors or customers', () => {
  assert.match(sql, /security_invoker=true/);
  assert.match(sql, /REVOKE ALL ON public\.powerhouse_agent_tasks_v1 FROM PUBLIC,anon,authenticated/);
});
