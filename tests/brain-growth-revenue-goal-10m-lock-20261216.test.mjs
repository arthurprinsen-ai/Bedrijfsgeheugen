import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lock = JSON.parse(readFileSync('supabase/migration-history.lock.json', 'utf8'));

test('the revenue goal migration is in the lock exactly once, after production readback', () => {
  const rows = lock.applied.filter((m) => m.version === '20261216070000');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'growth_revenue_goal_10m_v1');
});

test('the lock stays sorted by version', () => {
  const versions = lock.applied.map((m) => m.version);
  assert.deepEqual([...versions].sort(), versions);
});
