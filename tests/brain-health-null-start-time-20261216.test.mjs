import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync('supabase/migrations/20261216080000_bg_gezondheid_meten_null_start_time_last_v1.sql', 'utf8');

test('the latest cron status and message ignore runs without a start time', () => {
  const picks = sql.match(/order by d\.start_time desc nulls last limit 1/g) || [];
  assert.equal(picks.length, 2);
  assert.ok(!/order by d\.start_time desc limit 1/.test(sql));
});

test('the health function keeps its contract', () => {
  assert.match(sql, /create or replace function public\.bg_gezondheid_meten\(\)/i);
  assert.match(sql, /returns table\(onderdeel text, soort text, status text, detail text\)/i);
  assert.match(sql, /security definer/i);
  assert.match(sql, /laatste run faalde: /);
});
