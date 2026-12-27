import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calibrationRejection,canCommitCalibration} from '../supabase/functions/powerhouse-forecast-calibrator/openai-calibration.mjs';
import {persistUncertainCalibration} from '../supabase/functions/powerhouse-forecast-calibrator/persist-uncertainty.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const payload={forecast:{created_at:'2026-10-01T09:00:00Z',horizon_end:'2026-10-20'},external_signals:[{ref:'news:0'},{ref:'news:1'}],search_signals:[]};
const good={outcome:'materialized',confidence:0.8,actual_event_at:'2026-10-10',evidence_refs:['news:0','news:1']};

test('every rejected verdict names the rule that stopped it and a proven one has none',()=>{
  assert.equal(calibrationRejection(good,payload),null);
  assert.equal(canCommitCalibration(good,payload),true);
  const cases=[[{outcome:'uncertain'},'MODEL_UNCERTAIN'],[{outcome:'missed'},'MODEL_MISSED_UNPROVEN'],[{outcome:'maybe'},'OUTCOME_INVALID'],
    [{confidence:0.59},'CONFIDENCE_TOO_LOW'],[{confidence:1.1},'CONFIDENCE_TOO_LOW'],[{evidence_refs:['news:0','news:0']},'TOO_FEW_REFERENCES'],
    [{evidence_refs:['news:0','news:9']},'UNKNOWN_REFERENCE'],[{actual_event_at:''},'EVENT_DATE_FORMAT'],[{actual_event_at:'2026-10'},'EVENT_DATE_FORMAT'],
    [{actual_event_at:'2026-09-31'},'EVENT_DATE_INVALID'],[{actual_event_at:'2026-09-01'},'EVENT_BEFORE_FORECAST'],[{actual_event_at:'2026-10-21'},'EVENT_AFTER_HORIZON']];
  for(const [change,reason] of cases){
    assert.equal(calibrationRejection({...good,...change},payload),reason);
    assert.equal(canCommitCalibration({...good,...change},payload),false);
  }
});
test('the verdict and its rejection are stored with the uncertain result',async()=>{
  let saved;
  const chain={update(v){saved=v;return this;},eq(){return this;},async select(){return {error:null,data:[{obligation_id:'o',status:'OPEN',payload:saved.payload,due_at:saved.due_at}]};}};
  await persistUncertainCalibration({db:{from:()=>chain},obligation:{obligation_id:'o',payload:{forecast_revision:'r'}},
    calibration:{...good,evidence_refs:['news:0'],reason:'proof',rejection:'TOO_FEW_REFERENCES'}});
  assert.equal(saved.payload.last_result,'uncertain');
  assert.equal(saved.payload.last_rejection,'TOO_FEW_REFERENCES');
  assert.deepEqual(saved.payload.last_verdict,{outcome:'materialized',actual_event_at:'2026-10-10',evidence_refs:['news:0']});
});
const sql=read('supabase/migrations/20261227090000_calibration_rejection_reason_v1.sql').replace(/--.*$/gm,'');
const closure=sql.slice(0,sql.indexOf('revoke all')), rejudge=sql.slice(sql.indexOf('with unexplained'));
test('a forecast the model found proven is never closed by the hourly job',()=>{
  const allowed=closure.match(/last_rejection' in \(([^)]*)\)/)[1];
  assert.deepEqual(allowed.match(/[A-Z_]+/g).sort(),['INSUFFICIENT_EVIDENCE','MODEL_MISSED_UNPROVEN','MODEL_UNCERTAIN']);
  assert.match(closure,/f\.horizon_end < p_today-30/);
  assert.doesNotMatch(closure,/'materialized'|'missed'|insert into/i);
});
test('only public verdicts without a stored reason are judged again, without a hit or a miss',()=>{
  assert.match(rejudge,/f\.scope in \('segment','market','technology','regulation','behavior'\)/);
  assert.match(rejudge,/not \(o\.payload \? 'last_rejection'\)/);
  assert.match(rejudge,/contract_closure'='powerhouse-unprovable-public-forecast-closure-v1'/);
  assert.match(rejudge,/'previous_status',u\.previous_status/);
  assert.doesNotMatch(rejudge,/insert into|'materialized'|'missed'|brier/i);
  assert.doesNotMatch(sql,/cron\.schedule|create\s+table|drop\s+/i);
  assert.doesNotMatch(sql,/grant[^;]*\b(anon|authenticated)\b/i);
});
