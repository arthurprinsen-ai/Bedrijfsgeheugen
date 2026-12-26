import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectHorizonSignals,hasEnoughCalibrationEvidence,publicCalibrationPayload,canCommitCalibration} from '../supabase/functions/powerhouse-forecast-calibrator/openai-calibration.mjs';

const sql=readFileSync(new URL('../supabase/migrations/20261226100000_self_improvement_obligation_identity_v1.sql',import.meta.url),'utf8');
const edge=readFileSync(new URL('../supabase/functions/powerhouse-forecast-calibrator/index.ts',import.meta.url),'utf8');
const forecast={scope:'market',topic_key:'AI Act en mkb',created_at:'2026-11-01T08:00:00Z',horizon_end:'2026-11-30',probability:0.6};
const row=(url,onderwerp,gepubliceerd_op,vertrouwen=0.7,titel='Nieuws')=>({url,onderwerp,gepubliceerd_op,vertrouwen,titel});

test('the obligation upsert never writes immutable identity columns',()=>{
  const branch=sql.slice(sql.indexOf('do update set'),sql.indexOf('get diagnostics v_handoffs_changed'));
  const written=[...branch.matchAll(/^\s+(\w+)=/gm)].map(m=>m[1]);
  assert.ok(written.includes('evidence')&&written.includes('owner'));
  for(const column of ['id','obligation_type','capability_id','business_entity','business_period','business_timezone','payload_sha256','change_id','created_at'])assert.equal(written.includes(column),false,column);
  assert.doesNotMatch(sql,/(disable|drop|create)\s+trigger|cron\.schedule|create\s+table/i);
});

test('evidence is chosen on topic and horizon, not on a global confidence ranking',()=>{
  const noise=Array.from({length:80},(_,i)=>row(`https://n.example/${i}`,'Geopolitiek','2026-11-10T00:00:00Z',0.99));
  const chosen=selectHorizonSignals([...noise,
    row('https://a.example','AI Act en mkb','2026-11-05T00:00:00Z'),
    row('https://b.example','AI Act en mkb','2026-11-30T20:00:00Z'),
    row('https://before.example','AI Act en mkb','2026-10-31T00:00:00Z'),
    row('https://after.example','AI Act en mkb','2026-12-02T00:00:00Z')],forecast).map(x=>x.url);
  assert.deepEqual(chosen.sort(),['https://a.example','https://b.example']);
});

test('a short topic word only matches whole words in a title',()=>{
  const rows=[row('https://mail.example','Overig','2026-11-05T00:00:00Z',0.9,'Nieuwe e-mailregels'),row('https://ai.example','Overig','2026-11-05T00:00:00Z',0.6,'AI in het mkb'),row('https://detail.example','Overig','2026-11-05T00:00:00Z',0.6,'Detailhandel groeit')];
  assert.deepEqual(selectHorizonSignals(rows,forecast).map(x=>x.url),['https://ai.example']);
});

test('without a valid horizon nothing qualifies',()=>{
  const rows=[row('https://a.example','AI Act en mkb','2026-11-05T00:00:00Z')];
  assert.deepEqual(selectHorizonSignals(rows,{...forecast,horizon_end:null}),[]);
  assert.deepEqual(selectHorizonSignals(rows,{...forecast,created_at:null}),[]);
});

test('the evidence precheck skips only what the unchanged gate can never commit',()=>{
  const payload=refs=>publicCalibrationPayload({forecast,external_signals:refs.map(ref=>({ref,title:'x'})),search_signals:[]});
  const verdict=p=>({outcome:'materialized',confidence:0.9,actual_event_at:'2026-11-10',evidence_refs:p.external_signals.map(s=>s.ref)});
  const one=payload(['https://a.example']),two=payload(['https://a.example','https://b.example']);
  assert.equal(hasEnoughCalibrationEvidence(one),false);
  assert.equal(canCommitCalibration(verdict(one),one),false);
  assert.equal(hasEnoughCalibrationEvidence(two),true);
  assert.equal(canCommitCalibration(verdict(two),two),true);
  assert.equal(canCommitCalibration({...verdict(two),outcome:'missed'},two),false);
});

test('the runtime checks evidence before it pays for a model call',()=>{
  assert.ok(edge.indexOf('hasEnoughCalibrationEvidence(payload)')<edge.indexOf('await requestForecastPlan('));
  assert.ok(edge.includes('selectHorizonSignals(external||[],f)'));
});
