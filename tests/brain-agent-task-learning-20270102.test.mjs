import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../supabase/migrations/${p}`, import.meta.url), 'utf8');
const sql = read('20270102151500_agent_task_learning_v1.sql');
const first = read('20270102142500_agent_task_guard_v1.sql');

test('no earlier requirement of the guard is dropped', () => {
  for (const code of first.match(/'AGENT_TASK_[A-Z_]+/g)) assert.ok(sql.includes(code), code);
  assert.match(sql, />=3 THEN/);
});

test('a receiver cannot erase what the sender handed over', () => {
  assert.match(sql, /e := coalesce\(OLD\.evidence,'\{\}'::jsonb\) \|\| e;/);
});

test('a returned task keeps its history and loses the rejected proof', () => {
  assert.match(sql, /AGENT_TASK_RETURN_NEEDS_REASON_AND_NEXT_ACTION/);
  assert.match(sql, /e - 'live_proof' - 'outcome','\{returns\}'/);
});

test('a task leaves a lesson the next builder can read', () => {
  assert.match(sql, /AGENT_TASK_LESSON_REQUIRED/);
  assert.match(sql, /CREATE VIEW public\.powerhouse_agent_lessons_v1 WITH \(security_invoker=true\)/);
  assert.match(sql, /REVOKE ALL ON public\.powerhouse_agent_lessons_v1 FROM PUBLIC,anon,authenticated/);
  assert.doesNotMatch(sql, /cron\.schedule|CREATE TABLE|net\.http_post/i);
});
