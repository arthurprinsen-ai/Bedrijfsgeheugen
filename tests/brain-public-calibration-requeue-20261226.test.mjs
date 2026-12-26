import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sql=readFileSync(new URL('../supabase/migrations/20261226230000_public_calibration_requeue_v1.sql',import.meta.url),'utf8').replace(/--.*$/gm,'');
const part=(from,to)=>sql.slice(sql.indexOf(from),sql.indexOf(to,sql.indexOf(from)));
const requeue=sql.slice(0,sql.indexOf('create or replace function'));
const closure=part('create or replace function public.powerhouse_close_unprovable_public_forecasts_v1','revoke all');
const job=part('create or replace function public.powerhouse_expire_stale_forecasts_v1','revoke all');
const publicScope=/f\.scope in \('segment','market','technology','regulation','behavior'\)/;

test('only public attempts from before the repaired selection are offered again',()=>{
  assert.match(requeue,publicScope);
  assert.match(requeue,/last_result'='uncertain'/);
  assert.match(requeue,/last_attempt_at'\)::timestamptz < timestamptz '2026-12-26 09:34:22\+00'/);
  assert.match(requeue,/'previous_due_at',o\.due_at/);
  assert.doesNotMatch(requeue,/status='CLOSED'|update public\.powerhouse_forecasts/i);
});
test('closing never writes a hit, a miss or a calibration row',()=>{
  assert.doesNotMatch(closure,/insert into/i);
  assert.doesNotMatch(closure,/'missed'|'materialized'|outcome_value|brier/i);
  assert.match(closure,/'outcome','not_testable'/);
});
test('a forecast only closes after a judgement by the repaired selection, 30 days past its horizon',()=>{
  assert.match(closure,publicScope);
  assert.match(closure,/f\.horizon_end < p_today-30/);
  assert.match(closure,/last_attempt_at'\)::timestamptz >= timestamptz '2026-12-26 09:34:22\+00'/);
  assert.match(closure,/last_attempt_at'\)::timestamptz >= \(f\.horizon_end\+30\)/);
  assert.match(closure,/not exists \(select 1 from public\.powerhouse_forecast_calibration/);
});
test('the existing hourly job keeps the private closure and reports both counts',()=>{
  assert.match(job,/powerhouse_close_untestable_forecasts_v1\(p_today\)/);
  assert.match(job,/powerhouse_close_unprovable_public_forecasts_v1\(p_today\)/);
  assert.match(job,/public_not_testable/);
});
test('no new scheduler, table or public access',()=>{
  assert.doesNotMatch(sql,/cron\.schedule|create\s+table|create\s+trigger|drop\s+/i);
  assert.doesNotMatch(sql,/grant[^;]*\b(anon|authenticated)\b/i);
});
