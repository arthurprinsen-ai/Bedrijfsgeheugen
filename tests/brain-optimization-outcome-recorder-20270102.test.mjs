import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ADVANCED_CANDIDATE_STATUSES} from '../scripts/brain/innovation-original-owner-readback.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sql=read('supabase/migrations/20270102183000_optimization_outcome_recorder_v1.sql').replace(/--.*$/gm,'');
const skill=read('.agents/skills/powerhouse-innovation-opportunity/SKILL.md');

test('a result needs metric, baseline, observation, limit, source and sample size',()=>{
  for(const key of ['metric','baseline','observed','decision','not_claimed','source','method','measured_by'])
    assert.ok(sql.includes(`'${key}'`),key);
  assert.match(sql,/OUTCOME_SAMPLE_SIZE_REQUIRED/);
  assert.match(sql,/p_status='kept' and \(p_measured_outcome->>'sample_size'\)::numeric < 30/);
});
test('recording a result never approves, reopens or overwrites a decision',()=>{
  assert.match(sql,/OUTCOME_CANNOT_CLAIM_APPROVAL/);
  assert.match(sql,/CANDIDATE_ALREADY_DECIDED/);
  assert.match(sql,/CANDIDATE_VERSION_CONFLICT/);
});
test('the reviewed content stays as it was, so the source revision stays valid',()=>{
  const updates=sql.match(/\bupdate public\.[\s\S]*?returning/g)||[];
  assert.equal(updates.length,1);
  const columns=[...updates[0].matchAll(/^\s*(?:set )?(\w+)=/gm)].map(m=>m[1]);
  assert.deepEqual(columns,['status','measured_outcome','outcome_evidence','notes','updated_at']);
});
test('every recorded status is one the daily readback can hold',()=>{
  const list=sql.match(/p_status not in \(([^)]+)\)/)[1].match(/\w+/g);
  assert.deepEqual(list,['measuring','kept','rejected','rolled_back']);
  for(const status of list)assert.ok(ADVANCED_CANDIDATE_STATUSES.includes(status),status);
});
test('only the service role can record and nothing new is scheduled or stored',()=>{
  assert.match(sql,/revoke all on function[\s\S]*from public,anon,authenticated/);
  assert.match(sql,/to service_role/);
  assert.doesNotMatch(sql,/security definer|cron\.schedule|create table|net\.http/i);
});
test('the daily innovation run is told to use the recording step',()=>{
  assert.match(skill,/powerhouse_record_optimization_outcome_v1/);
  assert.match(skill,/obligation OPEN/);
});
