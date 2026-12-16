import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sql = read('supabase/migrations/20261216130000_agents_do_work_v1.sql');
const orchestrator = read('supabase/functions/powerhouse-content-orchestrator/index.ts');

test('post model is backtested, private and consumed by the content owner', () => {
  assert.match(sql, /then 'EXPLOIT' else 'EXPLORE'/);
  for (const view of ['training', 'backtest', 'next_test']) assert.ok(sql.includes(`revoke all on public.powerhouse_post_model_${view}_v1 from public, anon, authenticated;`));
  assert.match(orchestrator, /from\('powerhouse_post_model_next_test_v1'\)/);
  assert.match(orchestrator, /post_performance_model:postPerformanceModel,measured_next_post_test/);
  assert.match(orchestrator, /for\(const field of \['post_performance_model',/);
});

test('an undeployed proposal cannot block CRO and only human sessions count', () => {
  assert.match(sql, /status='PLANNED' and created_at < now\(\)-interval '14 days'/);
  assert.match(sql, /human_sessions/);
});


test('migration lock row is recorded after provider readback', () => {
  const lock = JSON.parse(read('supabase/migration-history.lock.json'));
  assert.ok(lock.applied.some((entry) => entry.version === '20261216130000'));
});
