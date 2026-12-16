import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = 'supabase/migrations';
const star = JSON.parse(readFileSync('config/growth-north-star-v1.json', 'utf8'));
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const withFn = files.filter((f) => readFileSync(`${dir}/${f}`, 'utf8').includes('FUNCTION public.powerhouse_capture_growth_source_daily_v1'));
const latest = readFileSync(`${dir}/${withFn[withFn.length - 1]}`, 'utf8');
const goal = Number(/v_goal numeric := (\d+);/.exec(latest)?.[1]);

test('the daily revenue job in the latest migration uses the north star revenue target', () => {
  assert.equal(goal, star.targets.revenue_eur_12m);
});

test('the replacement keeps the function private to the service role', () => {
  assert.match(latest, /REVOKE ALL ON FUNCTION public\.powerhouse_capture_growth_source_daily_v1\(date\) FROM PUBLIC,anon,authenticated/);
  assert.match(latest, /GRANT EXECUTE ON FUNCTION public\.powerhouse_capture_growth_source_daily_v1\(date\) TO service_role/);
});

test('the replacement still reports gap and progress against the goal', () => {
  for (const key of ['unproven_gap_eur', 'goal_progress_pct', 'observed_revenue_365d_eur']) assert.ok(latest.includes(key), key);
});

test('the function body is terminated so the following REVOKE parses', () => {
  assert.match(latest, /\$function\$\s*;\s*\n[\s\S]*REVOKE ALL ON FUNCTION/);
});
