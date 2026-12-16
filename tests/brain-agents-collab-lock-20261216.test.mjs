import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lock = JSON.parse(readFileSync('supabase/migration-history.lock.json', 'utf8'));

test('both agent collaboration migrations are in the lock exactly once, after production readback', () => {
  for (const [version, name] of [['20261216080000', 'bg_gezondheid_meten_null_start_time_last_v1'], ['20261216081000', 'agent_registry_customer_owner_components_v1']]) {
    const rows = lock.applied.filter((m) => m.version === version);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, name);
  }
});

test('the lock stays sorted by version', () => {
  const versions = lock.applied.map((m) => m.version);
  assert.deepEqual([...versions].sort(), versions);
});
