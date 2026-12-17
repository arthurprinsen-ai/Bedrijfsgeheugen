import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sql = fs.readFileSync(new URL('../supabase/migrations/20261217090000_bg_gezondheid_running_job_not_failed_v1.sql', import.meta.url), 'utf8');

test('health status comes from finished runs only', () => {
  assert.equal(sql.match(/d\.status in \('succeeded','failed'\) order by/g).length, 2);
});

test('a run that never finishes and a failed run both stay red', () => {
  assert.match(sql, /interval '1 hour'/);
  assert.match(sql, /when r\.vastgelopen then 'fout'/);
  assert.match(sql, /when r\.laatste_status<>'succeeded' then 'fout'/);
});

test('migration lock row is recorded after provider readback', () => {
  const lock = JSON.parse(fs.readFileSync(new URL('../supabase/migration-history.lock.json', import.meta.url), 'utf8'));
  assert.ok(lock.applied.some((entry) => entry.version === '20261217090000'));
});
