import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql=readFileSync('supabase/migrations/20261227210000_private_forecast_review_v1.sql','utf8');
const previous=readFileSync('supabase/migrations/20261226230000_public_calibration_requeue_v1.sql','utf8');
const review=sql.slice(sql.indexOf('create or replace function public.powerhouse_review_private_forecasts_v1'),sql.indexOf('create or replace function public.powerhouse_expire_stale_forecasts_v1'));
const job=sql.slice(sql.indexOf('create or replace function public.powerhouse_expire_stale_forecasts_v1'));
const verdicts=[...review.slice(review.indexOf('case when d.replied'),review.indexOf('end as verdict')).matchAll(/then '(\w+)'|else '(\w+)'/g)].map(m=>m[1]||m[2]);

test('a reply and an unreadable channel are decided before any waiting or closing',()=>{
  assert.deepEqual(verdicts.slice(0,2),['NEEDS_ASSESSMENT','CHANNEL_NOT_READABLE']);
  assert.equal(verdicts.at(-1),'NO_PROOF_AFTER_EMAIL_CONTACT');
  assert.ok(verdicts.indexOf('MAILBOX_NOT_READ')<verdicts.length-1);
});

test('only email counts as readable and unknown channels do not',()=>{
  assert.equal((review.match(/in \('email','e-mail'\)/g)||[]).length,2);
  assert.equal((review.match(/else 'unreadable' end/g)||[]).length,2);
  assert.match(review,/source_key='gmail'/);
});

test('only the last verdict closes and only a running wait moves the date',()=>{
  assert.match(review,/o\.status='OPEN' and r\.verdict='NO_PROOF_AFTER_EMAIL_CONTACT'/);
  assert.match(review,/o\.status='OPEN' and r\.verdict='WAITING' and r\.next_review>now\(\)/);
  assert.equal((review.match(/set due_at=/g)||[]).length,1);
  assert.match(review,/now\(\)\+interval '7 days'/);
});

test('the review never records a hit or a miss',()=>{
  assert.doesNotMatch(review,/insert into public\.|'missed'|'materialized'|brier/i);
  assert.match(review,/'outcome','not_testable'/);
});

test('the hourly job keeps its steps, its error row and closed access',()=>{
  for(const step of ['powerhouse_close_untestable_forecasts_v1(p_today)','powerhouse_close_unprovable_public_forecasts_v1(p_today)',"'forecast-closure','fout'"]){
    assert.ok(job.includes(step)&&previous.includes(step),step);
  }
  assert.ok(job.indexOf('powerhouse_review_private_forecasts_v1(p_today)')>job.indexOf('powerhouse_close_untestable_forecasts_v1(p_today)'));
  assert.equal((sql.match(/from public, anon, authenticated/g)||[]).length,2);
});
