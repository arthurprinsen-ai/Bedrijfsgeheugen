import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
const migration = read('supabase/migrations/20261130111124_forecast_resolution_temporal_fence_v1.sql');
const replay = 'tests/brain-forecast-resolution-temporal-fence.sh';
const workflow = read('.github/workflows/required-test.yml');

test('first-party resolution uses a strict event-time fence in addition to the original horizon and identity', () => {
  assert.match(migration, /WHERE f\.topic_key = 'commercial_progression'::text AND o\.occurred_at > f\.created_at AND o\.occurred_at::date >= f\.horizon_start AND o\.occurred_at::date <= f\.horizon_end/);
  assert.match(migration, /o\.person_key = f\.scope_key/);
  assert.match(migration, /lower\(o\.company_key\) = lower\(f\.scope_key\)/);
  assert.match(migration, /NOT \(EXISTS \( SELECT 1[\s\S]*c\.forecast_id = f\.forecast_id AND c\.outcome_value IS NOT NULL/);
  assert.match(migration, /with \(security_invoker = true\)/i);
  const sql = migration.replace(/^--.*$/gm, '');
  assert.match(sql, /revoke all on public\.powerhouse_forecast_resolution_candidates_v3 from public, anon, authenticated;/i);
  assert.match(sql, /grant select on public\.powerhouse_forecast_resolution_candidates_v3 to service_role;/i);
  assert.equal((sql.match(/\bgrant\b/gi)||[]).length, 1);
  assert.doesNotMatch(sql, /\b(?:insert into|delete from|update public|alter table|drop view)\b/i);
});

test('SQL replay is wired to the existing exact-head isolated PostgreSQL 17 job', () => {
  const shell = read(replay);
  assert.match(workflow, /image: postgres:17/);
  assert.match(workflow, /run: node --test tests\/brain-forecast-resolution-temporal-fence\.test\.mjs/);
  assert.match(shell, /FORECAST_REPLAY_REQUIRES_DISPOSABLE_POSTGRES/);
  assert.match(shell, /actual IS DISTINCT FROM ARRAY\[13,31\]/);
  assert.match(shell, /ROLLBACK;/);
  const syntax = spawnSync('bash', ['-n', new URL('../'+replay, import.meta.url).pathname], {encoding:'utf8'});
  assert.equal(syntax.status, 0, syntax.stderr);
});

test('execute exact migration against synthetic PostgreSQL fixtures when disposable CI database is supplied', {skip: !process.env.DATABASE_URL}, () => {
  assert.equal(process.env.DATABASE_URL, 'postgresql://postgres:test-only@localhost:5432/lease_integration');
  const result = spawnSync('bash', [new URL('../'+replay, import.meta.url).pathname], {encoding:'utf8', timeout:60000});
  assert.equal(result.status, 0, result.stderr || String(result.error || ''));
  assert.match(result.stdout, /FORECAST_TEMPORAL_FENCE_POSTGRES17_PROVEN/);
});

// The existing exact-head PostgreSQL job also executes calibration lineage DDL and ACL parity.
if (process.env.DATABASE_URL) await import('./brain-forecast-calibration-lineage-projection-20261229.test.mjs');
