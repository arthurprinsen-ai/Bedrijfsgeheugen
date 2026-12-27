import test from 'node:test';
import assert from 'node:assert/strict';
import {publicCalibrationPayload,calibrationRejection} from '../supabase/functions/powerhouse-forecast-calibrator/openai-calibration.mjs';
const signal=(n,extra={})=>({ref:`https://example.org/${n}`,topic:'t',title:'x',published_at:'2026-09-29T00:52:00+00:00',...extra});
const build=(forecast,first={})=>publicCalibrationPayload({forecast:{scope:'market',topic_key:'t',...forecast},external_signals:[signal(0,first),signal(1)],search_signals:[]});
// Real production forecasts of 27 December 2026, through the same payload builder as production.
test('a proven forecast with a full database timestamp passes the whole route',()=>{
  for(const [created_at,horizon_end,actual_event_at] of [
    ['2026-09-21T06:08:01.325493+00:00','2026-10-19','2026-09-29T00:52:00+00:00'],
    ['2026-11-30T06:08:01.950492+00:00','2026-12-23','2026-12-22'],
    ['2026-09-24T06:08:01.173795+00:00','2026-10-18','2026-09-25T20:00:00+00:00']]){
    const payload=build({created_at,horizon_end});
    assert.equal(Date.parse(payload.forecast.created_at),Date.parse(created_at));
    assert.equal(calibrationRejection({outcome:'materialized',confidence:0.8,actual_event_at,evidence_refs:['news:0','news:1']},payload),null);
  }
});
test('publication times stay readable for the model',()=>{
  const payload=build({created_at:'2026-09-21T06:08:01.325493+00:00',horizon_end:'2026-10-19'},{published_at:'2026-09-25T20:00:01.123456+00:00'});
  assert.equal(payload.external_signals[0].published_at,'2026-09-25T20:00:01.123456+00:00');
  assert.doesNotMatch(JSON.stringify(payload),/REDACTED/);
});
test('phone numbers and addresses are still removed, also next to a date',()=>{
  const payload=build({created_at:'2026-09-21T06:08:01Z',horizon_end:'2026-10-19',predicted_problem:'bel 06 12 345 678 op 2026-09-21T06:08:01Z'},
    {title:'+31 6 1234 5678',summary:'mail jan@example.org'});
  const sent=JSON.stringify(payload);
  assert.doesNotMatch(sent,/345 678|1234 5678|jan@example\.org/);
  assert.match(payload.external_signals[0].title,/REDACTED_PHONE/);
});
test('an impossible timestamp is not accepted as a date',()=>{
  assert.equal(calibrationRejection({outcome:'materialized',confidence:0.8,actual_event_at:'2026-10-01',evidence_refs:['news:0','news:1']},
    build({created_at:'2026-13-41T06:08:01.325493+00:00',horizon_end:'2026-10-19'})),'FORECAST_WINDOW_INVALID');
});
