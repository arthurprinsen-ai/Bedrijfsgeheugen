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

test('the customer agent owns real components in the team registry', () => {
  const view = readFileSync('supabase/migrations/20261216081000_agent_registry_customer_owner_components_v1.sql', 'utf8');
  assert.match(view, /'customer'::text[^)]*ARRAY\['powerhouse-portal-visual-assurance-sync-v1'::text, 'powerhouse-original-handoff-ack'::text\]/);
  assert.match(view, /with \(security_invoker=true\)/);
  assert.match(view, /grant select on public\.powerhouse_agent_objective_registry_v1 to service_role/);
});

test('the health function stays fail-closed for browser roles', () => {
  assert.match(sql, /revoke all on function public\.bg_gezondheid_meten\(\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.bg_gezondheid_meten\(\) to service_role;/);
});
