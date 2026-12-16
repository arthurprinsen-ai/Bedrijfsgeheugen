import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../supabase/migrations/20261216170000_agent_handoff_coverage_v1.sql', import.meta.url), 'utf8');
const contract = sql.slice(sql.indexOf('from (values'), sql.indexOf(') v(producer_agent_id'));
const rows = [...contract.matchAll(/\('([a-z_]+)'(?:::text)?,'([a-z_]+)'(?:::text)?,'[^']+'(?:::text)?,'([a-z0-9_]+)'/g)];

test('all twelve agents produce at least one contracted handoff', () => {
  const producers = new Set(rows.map((r) => r[1]));
  for (const agent of ['revenue', 'sales', 'marketing', 'content', 'seo', 'cro', 'data_science_ml', 'innovation', 'engineering', 'operations', 'cfo', 'customer'])
    assert.ok(producers.has(agent), agent);
});

test('every contracted relation is measured', () => {
  for (const [, , , relation] of rows) assert.ok(sql.includes(`from public.${relation}`), relation);
});

test('revenue supply requires realised money and views stay private', () => {
  assert.match(sql, /from public\.powerhouse_sales_outcomes where revenue_eur > 0/);
  assert.doesNotMatch(sql, /\b(insert into|update public|delete from)\b/i);
});

test('migration lock row is recorded after provider readback', () => {
  const lock = JSON.parse(readFileSync(new URL('../supabase/migration-history.lock.json', import.meta.url), 'utf8'));
  assert.ok(lock.applied.some((entry) => entry.version === '20261216170000'));
});
