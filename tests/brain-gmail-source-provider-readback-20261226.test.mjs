import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GMAIL_SOURCE_PROBE,gmailSourceObservation,gmailSourceReadDue} from '../supabase/functions/_shared/composio-gmail-request.mjs';
const loop=readFileSync('supabase/functions/powerhouse-email-reply-loop/index.ts','utf8');

test('the probe reads at most one message id and never message content',()=>{
  assert.equal(GMAIL_SOURCE_PROBE.max_results,1);
  assert.equal(GMAIL_SOURCE_PROBE.include_payload,false);
  assert.equal(GMAIL_SOURCE_PROBE.verbose,false);
});
test('reads stay well inside the six hour source limit without an hourly call',()=>{
  const due=[...Array(24).keys()].filter(h=>gmailSourceReadDue(new Date(Date.UTC(2026,11,26,h,40))));
  assert.equal(due.length,12);
  assert.ok(due.every((h,i)=>i===0||h-due[i-1]===2));
});
test('one observation per hour, without personal data and without a commercial claim',()=>{
  const a=gmailSourceObservation(new Date('2026-12-26T14:40:05Z'),'probe'),b=gmailSourceObservation(new Date('2026-12-26T14:59:00Z'),'probe');
  assert.equal(a.p_dedupe_key,b.p_dedupe_key);
  assert.equal(a.p_source_key,'gmail');
  assert.equal(a.p_evidence.pii_persisted,false);
  assert.match(a.p_evidence.truth_boundary,/no delivery, reply, lead or revenue/);
  assert.doesNotMatch(JSON.stringify(a),/@/);
});
test('an observation is written only after Gmail itself answered; a failed read throws first',()=>{
  const read=loop.indexOf('if(probed)await gmailProbe(apiKey,account)'),write=loop.indexOf("db.rpc('powerhouse_record_source_observation_v1'"),fetchLoop=loop.indexOf('inbox.push(...await gmailFetch(');
  assert.ok(fetchLoop>0&&fetchLoop<write&&read>0&&read<write);
  const probe=loop.slice(loop.indexOf('async function gmailProbe'),loop.indexOf('function emailOf'));
  assert.match(probe,/successful!==true\)throw/);
  assert.doesNotMatch(probe,/SEND|DELETE|MODIFY/);
});
