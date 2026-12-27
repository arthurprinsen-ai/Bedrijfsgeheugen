import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calibrationRejection} from '../supabase/functions/powerhouse-forecast-calibrator/openai-calibration.mjs';
// Two real production verdicts of 27 December 2026 that were rejected on their date notation.
const cases=[
  [{created_at:'2026-09-24T06:08:01.173795+00:00',horizon_end:'2026-10-18'},{outcome:'materialized',confidence:0.83,actual_event_at:'2026-09-25T20:00:00+00:00',evidence_refs:['news:8','news:4']}],
  [{created_at:'2026-10-02T06:08:01.267584+00:00',horizon_end:'2026-10-29'},{outcome:'materialized',confidence:0.76,actual_event_at:'2026-10-02T06:46:14+00:00',evidence_refs:['news:1','news:0']}]];
const payload=forecast=>({forecast,external_signals:[0,1,4,8].map(n=>({ref:`news:${n}`})),search_signals:[]});
test('a UTC time in database notation is the same moment as Z',()=>{
  for(const [forecast,verdict] of cases){
    assert.equal(calibrationRejection(verdict,payload(forecast)),null);
    assert.equal(calibrationRejection({...verdict,actual_event_at:verdict.actual_event_at.replace('+00:00','Z')},payload(forecast)),null);
  }
});
test('other offsets, loose text and dates outside the window stay rejected',()=>{
  const [forecast,verdict]=cases[0], at=actual_event_at=>calibrationRejection({...verdict,actual_event_at},payload(forecast));
  for(const bad of ['2026-09-25T20:00:00+02:00','2026-09-25T20:00:00','2026-09-25 20:00:00+00:00','unknown',''])assert.equal(at(bad),'EVENT_DATE_FORMAT');
  assert.equal(at('2026-09-24T06:00:00+00:00'),'EVENT_BEFORE_FORECAST');
  assert.equal(at('2026-10-19T00:00:00+00:00'),'EVENT_AFTER_HORIZON');
});
test('one supporting source is still not enough and the model is told so',()=>{
  const [forecast,verdict]=cases[0];
  assert.equal(calibrationRejection({...verdict,evidence_refs:['news:8']},payload(forecast)),'TOO_FEW_REFERENCES');
  assert.match(readFileSync(new URL('../supabase/functions/powerhouse-forecast-calibrator/index.ts',import.meta.url),'utf8'),/minstens twee verschillende bronnen/);
});
