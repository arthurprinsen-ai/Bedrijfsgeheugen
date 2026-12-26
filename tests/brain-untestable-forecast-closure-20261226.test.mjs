import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sql=readFileSync(new URL('../supabase/migrations/20261226120000_untestable_forecast_closure_v1.sql',import.meta.url),'utf8');
const part=(from,to)=>sql.slice(sql.indexOf(from),sql.indexOf(to,sql.indexOf(from)));
const closure=part('create or replace function public.powerhouse_close_untestable_forecasts_v1','revoke all on function public.powerhouse_close_untestable_forecasts_v1');

test('closing never writes a hit, a miss or a calibration row',()=>{
  assert.doesNotMatch(closure,/insert into public\.powerhouse_forecast_calibration/i);
  assert.doesNotMatch(closure,/'missed'|'materialized'|outcome_value|brier/i);
  assert.match(closure,/status='invalidated'/);
  assert.match(closure,/'outcome','not_testable'/);
});
test('contact, public scope, open horizon and existing calibration keep a forecast out',()=>{
  assert.match(closure,/not exists \(select 1 from contacted c where c\.key=lower\(f\.scope_key\)\)/);
  assert.match(closure,/f\.scope in \('person','company'\)/);
  assert.match(closure,/f\.horizon_end < p_today-7/);
  assert.match(closure,/not exists \(select 1 from public\.powerhouse_forecast_calibration/);
  assert.match(closure,/least\(coalesce\(p_limit,2000\),2000\)/);
});
test('the trigger job keeps one open forecast per company and trigger',()=>{
  const job=part('commercial_buying_window','get diagnostics v_forecasts=row_count');
  for(const rule of [/not exists \(/,/open_forecast\.scope_key=r\.company_key/,/open_forecast\.status in \('active','claimed'\)/,/open_forecast\.forecast_key<>/])assert.match(job,rule);
});
test('no new scheduler, table or public access',()=>{
  assert.doesNotMatch(sql,/cron\.schedule|create\s+table|create\s+trigger|drop\s+/i);
  assert.equal(/grant[^;]*\b(anon|authenticated)\b/i.test(sql),false);
});
