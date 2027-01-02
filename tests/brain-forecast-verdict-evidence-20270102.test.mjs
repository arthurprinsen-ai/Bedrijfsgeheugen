import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calibrationRejection } from '../supabase/functions/powerhouse-forecast-calibrator/openai-calibration.mjs';

const sql=readFileSync(new URL('../supabase/migrations/20270102183000_forecast_verdict_evidence_v1.sql',import.meta.url),'utf8').replace(/--.*$/gm,'');
const part=(from,to)=>sql.slice(sql.indexOf(from),sql.indexOf(to,sql.indexOf(from)));
const rule=part('create or replace function public.powerhouse_calibration_fault_v1','revoke all');
const withdrawal=part('with refused as materialized','create or replace function public.powerhouse_guard_calibration_v1');
const guard=part('create or replace function public.powerhouse_guard_calibration_v1','create or replace function public.powerhouse_close');
const closure=part('create or replace function public.powerhouse_close_unprovable_public_forecasts_v1','revoke all');
const report=sql.slice(sql.indexOf('create or replace view public.powerhouse_forecast_verdict_report_v1'));

const payload={forecast:{created_at:'2026-09-15T06:00:00Z',horizon_end:'2026-10-15'},external_signals:[{ref:'news:0'},{ref:'news:1'}],search_signals:[]};
const hit=extra=>calibrationRejection({outcome:'materialized',confidence:0.8,actual_event_at:'2026-10-01',evidence_refs:['news:0','news:1'],...extra},payload);

test('the database refuses what the calibrator refuses on its evidence',()=>{
  assert.equal(hit({}),null);
  for(const [extra,name] of [[{actual_event_at:'2026-09-10'},'EVENT_BEFORE_FORECAST'],[{actual_event_at:'2026-10-16'},'EVENT_AFTER_HORIZON'],[{evidence_refs:['news:0']},'TOO_FEW_REFERENCES']]){
    assert.equal(hit(extra),name);
    assert.ok(rule.includes(`'${name}'`),name);
    assert.ok(closure.includes(`'${name}'`),name);
  }
});
test('silence is never a miss',()=>{
  assert.match(rule,/p_outcome=0[\s\S]+refusal_outcome_ids[\s\S]+canonical_brain_record_id[\s\S]+'MISS_WITHOUT_OBSERVED_REFUSAL'/);
  assert.match(guard,/raise exception 'FORECAST_VERDICT_REFUSED:%'/);
  assert.match(guard,/before insert or update/);
});
test('a withdrawal keeps the old rows and gives no verdict itself',()=>{
  assert.match(withdrawal,/'rows',r\.old_rows/);
  assert.match(withdrawal,/'previous_forecast'/);
  assert.match(withdrawal,/having bool_and\(/);
  assert.match(withdrawal,/set status='OPEN',due_at=now\(\)/);
  assert.doesNotMatch(withdrawal,/'missed'|'materialized'|'not_testable'|insert into/);
});
test('a technical refusal stays open, an evidence refusal ends after the wait',()=>{
  for(const technical of ['EVENT_DATE_FORMAT','UNKNOWN_REFERENCE','FORECAST_WINDOW_INVALID'])assert.ok(!closure.includes(technical),technical);
  assert.match(closure,/f\.horizon_end < p_today-30/);
  assert.match(closure,/last_attempt_at'\)::timestamptz >= \(f\.horizon_end\+30\)/);
  assert.match(closure,/'outcome','not_testable'/);
  assert.doesNotMatch(closure,/insert into/);
});
test('the report never shows a hit rate without both outcomes',()=>{
  assert.match(report,/case when least\(hits,misses\)>=10 then round\(hits/);
  assert.match(report,/'ONLY_HITS_CAN_BE_PROVEN'/);
  assert.match(report,/security_invoker=true/);
});
test('no new scheduler, table or public access',()=>{
  assert.doesNotMatch(sql,/cron\.schedule|create\s+table/i);
  assert.doesNotMatch(sql,/grant[^;]*\b(anon|authenticated)\b/i);
});
