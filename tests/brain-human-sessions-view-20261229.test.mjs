import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sql = readFileSync('supabase/migrations/20261229070000_human_sessions_daily_view_v1.sql', 'utf8');

test('view reads only non-robot sessions from the existing interaction table', () => {
  assert.match(sql, /from public\.bg_interacties/);
  assert.match(sql, /is_robot is not true/);
  assert.doesNotMatch(sql, /insert into|update public|delete from|create table/i);
});

test('view keeps the measurement epoch visible', () => {
  assert.match(sql, /filter_v6_active/);
  assert.match(sql, /date '2026-12-16'/);
});

test('qualified means two pages and engaged; engaged needs 10 s, 50% scroll or a click', () => {
  assert.match(sql, /seconds >= 10 or depth >= 50 or clicked/);
  assert.match(sql, /pages >= 2 and engaged/);
});

test('view runs with the caller rights and is closed to anon and authenticated', () => {
  assert.match(sql, /security_invoker=true/);
  assert.match(sql, /revoke all on public\.powerhouse_human_sessions_daily_v1 from public, anon, authenticated/);
  assert.match(sql, /grant select on public\.powerhouse_human_sessions_daily_v1 to service_role/);
});
