import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sql = read('supabase/migrations/20270102200000_agent_task_owner_and_builders_v1.sql');
const before = read('supabase/migrations/20270102170000_agent_team_all_work_v1.sql');

test('no earlier requirement is dropped', () => {
  for (const code of before.match(/'AGENT_TASK_[A-Z_]+/g)) assert.ok(sql.includes(code), code);
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /NULLIF|nullif\(btrim\(coalesce\(e->>'outcome',''\)\),''\) IS NULL/);
});

test('an update cannot replace the owner with an unregistered name', () => {
  const update = sql.slice(sql.indexOf('RETURN NEW;'));
  assert.match(update, /NEW\.owner IS DISTINCT FROM OLD\.owner\s+AND NOT EXISTS \(SELECT 1 FROM public\.powerhouse_agent_objective_registry_v1 r WHERE r\.agent_id=NEW\.owner\)/);
});

test('every earlier builder stays known and cannot approve', () => {
  assert.match(sql, /e := e - 'builders';/);
  assert.match(sql, /jsonb_array_elements_text\(coalesce\(OLD\.evidence->'builders'/);
  assert.match(sql, /UNION SELECT OLD\.evidence->>'built_by'/);
  assert.match(sql, /OR e->'builders' \? btrim\(e->>'verified_by'\)/);
});

test('the guard closes or moves no task itself', () => {
  assert.doesNotMatch(sql, /UPDATE public\.brain_obligations|DELETE FROM|INSERT INTO/i);
});
