import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql=readFileSync('supabase/migrations/20261228124000_keep_private_review_date_v1.sql','utf8');
const review=readFileSync('supabase/migrations/20261227220000_private_forecast_refusal_review_v1.sql','utf8');
const fixture=readFileSync('tests/supabase/predictive-uncertainty-retention-v1.sql','utf8');
const due=sql.slice(sql.indexOf('case when v_same_revision'),sql.indexOf("'OPEN'::text"));

test('the date of a waiting private review survives only for an unchanged forecast',()=>{
  assert.match(due,/case when v_same_revision and \(/);
  assert.match(due,/\{private_review,verdict\}'='WAITING'/);
  assert.match(due,/else p_canonical_due end/);
  assert.match(sql,/'last_confidence','private_review'\]/);
});

test('the merge reads the same contract and verdict that the review writes',()=>{
  const contract=due.match(/\{private_review,contract\}'='([^']+)'/)[1];
  assert.ok(review.includes(`'private_review',jsonb_build_object(\n           'contract','${contract}','verdict',r.verdict`));
  assert.match(review,/r\.verdict='WAITING' and r\.next_review>now\(\)/);
});

test('the public calibrator rule, closed rows and access are unchanged',()=>{
  assert.match(due,/'last_result'='uncertain' and p_previous_payload->>'last_attempt_at' is not null/);
  assert.match(sql,/if p_previous_status='CLOSED' then\s+return query select p_previous_payload,p_previous_due/);
  assert.match(sql,/from public,anon,authenticated/);
});

test('the provider fixture covers every branch of the private review',()=>{
  for(const name of ['private_review_date_is_kept','changed_forecast_drops_private_review','other_private_verdict_keeps_canonical_due','unknown_review_contract_is_ignored']) assert.ok(fixture.includes(name),name);
});
