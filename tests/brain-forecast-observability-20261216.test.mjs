import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sql = fs.readFileSync(path.join(root, 'supabase/migrations/20261216090000_forecast_resolution_observability_v1.sql'), 'utf8')
  .replace(/--.*$/gm, '');

test('debt without observed contact is censored, never a miss', () => {
  assert.match(sql, /'CENSORED_NO_OBSERVED_CONTACT'/);
  assert.doesNotMatch(sql, /\b(insert|update|delete)\b/i);
  assert.doesNotMatch(sql, /outcome_value|'missed'/i);
});

test('internal execution records do not count as contact', () => {
  assert.doesNotMatch(sql, /'execution_completed'|'not_executed'/);
});

test('view is additive, invoker-secured and service_role only', () => {
  const view = 'powerhouse_forecast_resolution_observability_v1';
  assert.match(sql, new RegExp(`create or replace view public\\.${view}\\s+with \\(security_invoker=true\\)`));
  assert.doesNotMatch(sql, /create or replace view public\.powerhouse_forecast_resolution_debt_v2/);
  assert.match(sql, new RegExp(`revoke all on public\\.${view} from public,anon,authenticated`));
  assert.match(sql, new RegExp(`grant select on public\\.${view} to service_role`));
});

test('migration lock row is recorded after provider readback', () => {
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'supabase/migration-history.lock.json'), 'utf8'));
  assert.ok(lock.applied.some((entry) => entry.version === '20261216090000'));
});
