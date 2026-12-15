import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync('supabase/migrations/20261215140000_powerhouse_external_signal_feeds_v1.sql', 'utf8');
const code = sql.replace(/--.*$/gm, '');

test('two feed views are security invoker and service-role only', () => {
  for (const view of ['powerhouse_external_signal_daily_v1', 'powerhouse_external_signal_brief_v1']) {
    assert.match(code, new RegExp(`create or replace view public\\.${view}\\s+with \\(security_invoker=true\\)`));
    assert.match(code, new RegExp(`revoke all on public\\.${view} from public, anon, authenticated`));
    assert.match(code, new RegExp(`grant select on public\\.${view} to service_role`));
  }
});

test('brief never lowers the publication gate and labels candidates', () => {
  assert.match(code, /ruis_reden is null/);
  assert.match(code, /gepubliceerd_op > now\(\) - interval '7 days'/);
  assert.match(code, /case when toegestaan then 'confirmed' else 'candidate' end/);
  assert.doesNotMatch(code, /update\s+public\.bg_externe_signalen|toegestaan\s*=\s*true/i);
});

test('handoff contract and seo owner include the new feeds', () => {
  assert.match(code, /'bg-externe-signalen'\]/);
  assert.match(code, /'seo','data_science_ml'[^)]*powerhouse_external_signal_daily_v1/);
  assert.match(code, /'seo','content'[^)]*powerhouse_external_signal_brief_v1/);
});

test('migration lock row is reconciled separately after provider readback', () => {
  const lock = JSON.parse(readFileSync('supabase/migration-history.lock.json', 'utf8'));
  assert.equal((lock.applied || []).some((e) => e.version === '20261215140000'), false);
});
