import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql=readFileSync('supabase/migrations/20261227220000_private_forecast_refusal_review_v1.sql','utf8');
const review=sql.slice(sql.indexOf('create or replace function public.powerhouse_review_private_forecasts_v1'),sql.indexOf('create or replace function public.powerhouse_expire_stale_forecasts_v1'));
const verdicts=[...review.slice(review.indexOf('case when d.replied'),review.indexOf('end as verdict')).matchAll(/then '(\w+)'|else '(\w+)'/g)].map(m=>m[1]||m[2]);
const at=name=>verdicts.indexOf(name);

test('a positive reply, an unread channel and a stale mailbox stop every final verdict',()=>{
  for(const final of ['MISSED_BY_REFUSAL','NO_PROOF_AFTER_REFUSAL','NO_PROOF_AFTER_OWNER_CHECK','NO_PROOF_AFTER_EMAIL_CONTACT']){
    for(const stop of ['NEEDS_ASSESSMENT','CHANNEL_NOT_READABLE','WAITING','MAILBOX_NOT_READ']) assert.ok(at(stop)>=0&&at(stop)<at(final),`${stop} before ${final}`);
  }
});

test('only an explicit refusal made after the forecast can count as a miss',()=>{
  assert.match(review,/filter \(where c\.kind='refusal' and c\.at>=f\.created_at\)/);
  assert.match(review,/d\.refusals is not null and d\.predicted_event in \('commercial_progression','commercial_buying_window'\)/);
  const refusal=review.match(/s\.outcome_type in \(([^)]*)\) then 'refusal'/)[1];
  assert.doesNotMatch(refusal,/no_response|no_reply|sent/);
  assert.equal((review.match(/insert into public\.powerhouse_forecast_calibration/g)||[]).length,1);
  assert.match(review,/r\.verdict='MISSED_BY_REFUSAL'/);
});

test('an owner check names its actions, saw no reply and is later than the period',()=>{
  assert.match(review,/'powerhouse-owner-inbox-check-v1'/);
  assert.match(review,/'reply_observed'='false'/);
  assert.match(review,/'action_ids' \? c\.action_id::text/);
  assert.match(review,/not coalesce\(c\.checked_on>f\.horizon_end,false\)/);
});

test('access stays closed and the job reports misses apart',()=>{
  assert.equal((sql.match(/from public, anon, authenticated/g)||[]).length,2);
  assert.match(sql,/private_missed=/);
});
