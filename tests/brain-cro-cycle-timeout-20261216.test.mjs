import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../supabase/migrations/20261216140000_cro_cycle_within_statement_timeout_v1.sql', import.meta.url), 'utf8');

test('CRO funnel query is indexed and limited to human sessions without raising the timeout', () => {
  assert.match(sql, /bg_interacties_human_window/);
  assert.match(sql, /human_sessions/);
  assert.match(sql, /SALESCYCLE_PATCH_ANCHOR_MISSING/);
  assert.doesNotMatch(sql, /set\s+(local\s+)?statement_timeout/i);
});

test('migration lock row is recorded after provider readback', () => {
  const lock = JSON.parse(readFileSync(new URL('../supabase/migration-history.lock.json', import.meta.url), 'utf8'));
  assert.ok(lock.applied.some((entry) => entry.version === '20261216140000'));
});
