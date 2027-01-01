import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const fixture = "with src as (\n  select '{\"promotion_permitted\":false,\"horizon_uncalibrated\":446}'::jsonb as e\n), base as (\n  select e,jsonb_build_object('contract','powerhouse-loop-wait-evidence-v1','waiting',true,'is_not_success',true,\n    'reason','FORECAST_REVIEWS_SCHEDULED','checked_at',now(),\n    'facts',jsonb_build_object('forecast_evidence',e,'outcome_gap',false,'experiment_decision_gap',false)) as v from src\n), fixtures as (\n  select f.* from base cross join lateral (values\n    ('exact wait',true,false,false,e,v,'observed',false,true),\n    ('no gaps',false,false,false,e,v,'observed',true,false),\n    ('outcome gap',true,true,false,e,v,'error',false,false),\n    ('experiment gap',true,false,true,e,v,'error',false,false),\n    ('missing wait',true,false,false,e,null::jsonb,'error',false,false),\n    ('wrong contract',true,false,false,e,jsonb_set(v,'{contract}','\"wrong\"'),'error',false,false),\n    ('waiting false',true,false,false,e,jsonb_set(v,'{waiting}','false'),'error',false,false),\n    ('waiting string',true,false,false,e,jsonb_set(v,'{waiting}','\"true\"'),'error',false,false),\n    ('success instead of wait',true,false,false,e,jsonb_set(v,'{is_not_success}','false'),'error',false,false),\n    ('wrong reason',true,false,false,e,jsonb_set(v,'{reason}','\"FORECAST_REVIEW_OVERDUE_OR_OTHER_GAP\"'),'error',false,false),\n    ('stale receipt',true,false,false,e,jsonb_set(v,'{checked_at}',to_jsonb(now()-interval '1 second')),'error',false,false),\n    ('future receipt',true,false,false,e,jsonb_set(v,'{checked_at}',to_jsonb(now()+interval '1 second')),'error',false,false),\n    ('different evidence',true,false,false,e,jsonb_set(v,'{facts,forecast_evidence,horizon_uncalibrated}','445'),'error',false,false),\n    ('missing evidence',true,false,false,e,v #- '{facts,forecast_evidence}','error',false,false),\n    ('contradictory outcome',true,false,false,e,jsonb_set(v,'{facts,outcome_gap}','true'),'error',false,false),\n    ('contradictory experiment',true,false,false,e,jsonb_set(v,'{facts,experiment_decision_gap}','true'),'error',false,false),\n    ('promotion true',true,false,false,jsonb_set(e,'{promotion_permitted}','true'),jsonb_set(v,'{facts,forecast_evidence,promotion_permitted}','true'),'error',false,false),\n    ('missing promotion',true,false,false,e-'promotion_permitted',v #- '{facts,forecast_evidence,promotion_permitted}','error',false,false),\n    ('outcome only',false,true,false,e,v,'error',false,false),\n    ('experiment only',false,false,true,e,v,'error',false,false),\n    ('missing outcome flag',true,null::boolean,false,e,v,'error',false,false),\n    ('missing experiment flag',true,false,null::boolean,e,v,'error',false,false),\n    ('missing calibration flag',null::boolean,false,false,e,v,'error',false,false)\n  ) f(label,calibration_gap,outcome_gap,experiment_decision_gap,forecast_calibration_evidence,v_wait,expected_state,expected_guard,expected_wait)\n), result as (\n select f.*,w.wait_proven,\n case when coalesce(outcome_gap,true) or coalesce(experiment_decision_gap,true) or (coalesce(calibration_gap,true) and not w.wait_proven) then 'error' else 'observed' end actual_state,\n not (coalesce(outcome_gap,true) or coalesce(calibration_gap,true) or coalesce(experiment_decision_gap,true)) actual_guard from fixtures f\n cross join lateral (select coalesce(\n      f.calibration_gap and not f.outcome_gap and not f.experiment_decision_gap\n      and v_wait->>'contract'='powerhouse-loop-wait-evidence-v1'\n      and v_wait->'waiting'='true'::jsonb\n      and v_wait->'is_not_success'='true'::jsonb\n      and v_wait->>'reason'='FORECAST_REVIEWS_SCHEDULED'\n      and v_wait->'checked_at'=to_jsonb(now())\n      and v_wait#>'{facts,forecast_evidence}'=f.forecast_calibration_evidence\n      and v_wait#>'{facts,outcome_gap}'='false'::jsonb\n      and v_wait#>'{facts,experiment_decision_gap}'='false'::jsonb\n      and f.forecast_calibration_evidence->'promotion_permitted'='false'::jsonb,\n      false) as wait_proven) w\n) select label,actual_state,actual_guard,wait_proven,\n (actual_state=expected_state and actual_guard=expected_guard and wait_proven=expected_wait) passed from result order by label;\n";
if (process.argv[2]==='--fixture-sql') {process.stdout.write(fixture);process.exit(0);}
const sql=readFileSync(process.env.REVENUE_FLYWHEEL_WAIT_MIGRATION || new URL('../supabase/migrations/20270101142000_original_revenue_flywheel_wait_receipt_v1.sql',import.meta.url),'utf8');
const mode=process.env.POWERHOUSE_LEARNING_EVAL_MODE||'HISTORICAL_REPLAY';
assert.ok(['HISTORICAL_REPLAY','SHADOW','CANARY'].includes(mode));
const normalize=s=>s.replace(/\s+/g,' ').trim();
const pred=s=>s.slice(s.indexOf('cross join lateral (select coalesce('),s.indexOf(' as wait_proven) w')+' as wait_proven) w'.length);
test('same canonical recorder, no new scheduler, exact original source guard',()=>{
  assert.match(sql,/^--[^\n]*\nBEGIN;/);
  assert.match(sql,/COMMIT;\s*$/);
  for(const hash of ['d6a759b289d503dcaf07cfaf11d62a63','f9a5c2bc9ecbfe972e853bdd8557172a']) assert.ok(sql.includes(hash));
  assert.equal((sql.match(/^CREATE OR REPLACE FUNCTION /gm)||[]).length,1);
  assert.match(sql,/CREATE OR REPLACE FUNCTION public\.powerhouse_record_flywheel_health_v1\(\)/);
  assert.doesNotMatch(sql,/cron\.schedule|cron\.unschedule|net\.http_|UPDATE\s+public\.powerhouse_forecasts|DELETE FROM|TRUNCATE/i);
  assert.equal((sql.match(/INSERT INTO|insert into/g)||[]).length,1);
  assert.match(sql,/on conflict \(dedupe_key\) do update/);
  assert.match(sql,/REVOKE ALL ON FUNCTION public\.powerhouse_record_flywheel_health_v1\(\) FROM PUBLIC,anon,authenticated/);
});
test('exact current wait is not success; guard false and promotion false preserved',()=>{
  assert.match(sql,/v_wait := public\.powerhouse_loop_wait_evidence_v1\('revenue-flywheel',now\(\)\)/);
  assert.match(sql,/v_wait->'checked_at'=to_jsonb\(now\(\)\)/);
  assert.match(sql,/v_wait#>'\{facts,forecast_evidence\}'=f.forecast_calibration_evidence/);
  assert.match(sql,/f.forecast_calibration_evidence->'promotion_permitted'='false'::jsonb/);
  assert.match(sql,/WAITING_EVIDENCE_NOT_SUCCESS/);
  assert.match(sql,/'guard_pass',not \(coalesce\(outcome_gap,true\) or coalesce\(calibration_gap,true\) or coalesce\(experiment_decision_gap,true\)\)/);
  assert.match(sql,/WAIT_EVIDENCE_UNAVAILABLE/);
  assert.match(sql,/when coalesce\(outcome_gap,true\) or coalesce\(experiment_decision_gap,true\) or \(coalesce\(calibration_gap,true\) and not w.wait_proven\)/);
});
test('exact native SELECT-only fixture bytes',()=>{
  assert.equal(createHash('sha256').update(fixture).digest('hex'),'6a28fe8d092ccbca755ffaa7a51a0f58599a5b464deea398935b65e10c912257');
  assert.match(fixture,/^with src as/);
  assert.doesNotMatch(fixture,/\b(?:INSERT INTO|CREATE TABLE|CREATE FUNCTION|UPDATE public\.|DELETE FROM)\b/i);
  assert.equal((fixture.match(/'error',false,false/g)||[]).length,21);
});
if(mode==='SHADOW') test('shadow matches identical predicate and state/guard failure branches from native replay',()=>{
  assert.equal(normalize(pred(sql)),normalize(pred(fixture)));
  for(const rule of ["when coalesce(outcome_gap,true) or coalesce(experiment_decision_gap,true) or (coalesce(calibration_gap,true) and not w.wait_proven)", "not (coalesce(outcome_gap,true) or coalesce(calibration_gap,true) or coalesce(experiment_decision_gap,true))"]) {assert.ok(normalize(sql).includes(rule));assert.ok(normalize(fixture).includes(rule));}
});
if(mode==='CANARY') test('pre-deployment source and ACL fail closed before commit',()=>{
  assert.ok(sql.indexOf('$source_guard$;')<sql.indexOf('CREATE OR REPLACE FUNCTION'));
  assert.ok(sql.indexOf('$acl_guard$;')<sql.indexOf('COMMIT;'));
  assert.match(sql,/ORIGINAL_REVENUE_FLYWHEEL_WAIT_SOURCE_DRIFT/);
  assert.match(sql,/ORIGINAL_REVENUE_FLYWHEEL_WAIT_ACL_DRIFT/);
  assert.match(sql,/NOT has_function_privilege\('service_role'/);
  assert.match(sql,/\{postgres=X\/postgres,service_role=X\/postgres\}/);
});
