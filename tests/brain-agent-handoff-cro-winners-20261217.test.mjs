import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sql = fs.readFileSync(new URL('../supabase/migrations/20261217100000_agent_handoff_cro_winners_v1.sql', import.meta.url), 'utf8')
  .replace(/--.*$/gm, '');

test('CRO winner handoffs are measured on decided experiments', () => {
  for (const consumer of ['content', 'engineering']) {
    assert.match(sql, new RegExp(`'cro','${consumer}','[^']+','social_experiments'`));
  }
  assert.match(sql, /status = 'COMPLETE' and besluit = 'verkennend_positief'/);
  assert.doesNotMatch(sql, /decision_queue/);
});

test('all 21 contracted handoffs stay listed', () => {
  const values = sql.slice(sql.indexOf('(values'), sql.indexOf(') v(producer_agent_id'));
  assert.equal((values.match(/^\s+\('/gm) || []).length, 21);
});

test('migration is recorded in the lock after production readback', () => {
  const lock = JSON.parse(fs.readFileSync(new URL('../supabase/migration-history.lock.json', import.meta.url), 'utf8'));
  assert.ok(JSON.stringify(lock).includes('"name":"agent_handoff_cro_winners_v1","version":"20261217100000"'));
});
