import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const read=(path)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const sql=read('supabase/migrations/20261229194500_forecast_calibration_lineage_projection_v1.sql');
const fixture=read('tests/supabase-forecast-calibration-lineage-projection-v1.sql');
const clean=sql.replace(/--.*$/gm,'');
const cte=clean.slice(clean.indexOf('forecast_debt_rows as materialized ('),clean.indexOf(', calibration AS ($new$'));
const classes=['LINEAGE_UNVERIFIED','OBLIGATION_NOT_OPEN','DEADLINE_UNKNOWN','DEADLINE_DUE','PRIVATE_REVIEW_WAITING','PUBLIC_REPORTED_UNCERTAIN','NO_REVIEW_EVIDENCE'];

test('same canonical obligations, forecast ID, key and source revision are jointly required',()=>{
  assert.match(cte,/o\.tenant_id='canonical' and o\.type='FORECAST_CALIBRATION'/);
  assert.match(cte,/o\.obligation_id='forecast-calibration:'\|\|f\.forecast_id::text/);
  assert.match(cte,/o\.payload->>'forecast_id'=f\.forecast_id::text/);
  assert.match(cte,/o\.payload->>'forecast_key'=f\.forecast_key/);
  assert.match(cte,/o\.payload->>'forecast_revision'=md5\(jsonb_build_array/);
  assert.match(cte,/created_at at time zone 'UTC'/);
});

test('same horizon population; calibrated and invalidated kept outside historical raw count',()=>{
  assert.match(cte,/f\.horizon_end < \(now\(\) at time zone 'Europe\/Amsterdam'\)::date/);
  assert.match(cte,/coalesce\(f\.status,''\) <> 'invalidated'/);
  assert.match(cte,/not exists \(\s*select 1 from public\.powerhouse_forecast_calibration c/);
});

test('missing lineage, missing deadline and actual overdue take precedence over claimed waiting',()=>{
  const idx=classes.map(x=>cte.indexOf("'"+x+"'"));
  assert(idx.every(x=>x>=0));
  assert.deepEqual([...idx].sort((a,b)=>a-b),idx);
  assert.match(cte,/when due_at<=now\(\) then 'DEADLINE_DUE'/);
  assert.match(cte,/when obligation_status is distinct from 'OPEN'/);
});

test('uncertainty requires private review contract or reported attempt; neither proves recovery',()=>{
  assert.match(cte,/private_review,contract\}'='powerhouse-private-forecast-review-v1'/);
  assert.match(cte,/nullif\(payload->>'last_attempt_at',''\) is not null/);
  assert.match(cte,/'promotion_permitted',false/);
});

test('legacy projection is appended; existing gate and state are never replaced',()=>{
  assert.match(clean,/\$old\$forecasts\.due_uncalibrated_forecasts\n   FROM opp,\$old\$/);
  assert.match(clean,/forecast_debt\.evidence AS forecast_calibration_evidence/);
  assert.match(clean,/'forecast_calibration_evidence',forecast_calibration_evidence/);
  assert.doesNotMatch(clean,/calibration_gap\s*[:=]|case when outcome_gap|state=excluded/i);
  assert.match(clean,/FORECAST_LINEAGE_VIEW_ANCHOR_DRIFT/);
  assert.match(clean,/FORECAST_LINEAGE_HEALTH_ANCHOR_DRIFT/);
});

test('no new scheduler or side effect; existing access separation maintained',()=>{
  assert.doesNotMatch(clean,/\b(insert into|update public\.|delete from|create table|cron\.schedule|drop table|alter table)\b/i);
  assert.match(clean,/security_invoker=true/);
  assert.match(clean,/revoke all .* from public,anon,authenticated/);
  assert.match(clean,/grant select .* to service_role/);
});

test('synthetic SQL reuses identical classification and excludes only original legacy populations',()=>{
  const rewritten=cte.replaceAll('public.powerhouse_forecasts','fixtures_forecasts')
    .replaceAll('public.revenue_learning_obligations','fixtures_obligations')
    .replaceAll('public.powerhouse_forecast_calibration','fixtures_calibration');
  assert(fixture.includes(rewritten));
  for (const id of ['bad-key','bad-revision','missing','closed-no-cal','due-now','due-unknown','no-evidence','no-attempt','private-wait','public-wait','older30','terminal-excluded','calibrated-excluded','horizon-today','future-horizon'])
    assert(fixture.includes("'"+id+"'"),id);
});

const nativeReplay='tests/brain-forecast-calibration-lineage-postgres17.sh';
test('native migration replay is bound to the existing isolated PostgreSQL exact-head workflow',()=>{
 const shell=read(nativeReplay);
 assert.match(shell,/FORECAST_LINEAGE_REQUIRES_DISPOSABLE_POSTGRES/);
 assert.match(shell,/FORECAST_LINEAGE_LEGACY_VIEW_CHANGED/);
 assert.match(shell,/FORECAST_LINEAGE_ACL_CHANGED/);
 assert.match(shell,/FORECAST_LINEAGE_ORIGINAL_EVENT_CHANGED/);
 assert.match(shell,/ROLLBACK;/);
 assert.match(read('tests/brain-forecast-resolution-temporal-fence.test.mjs'),/if \(process\.env\.DATABASE_URL\) await import\('\.\/brain-forecast-calibration-lineage-projection-20261229\.test\.mjs'\)/);
 const result=spawnSync('bash',['-n',new URL('../'+nativeReplay,import.meta.url).pathname],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
});
test('execute exact migration, old columns, ACL, classification, event dedupe and timezone on disposable PostgreSQL 17', {skip:!process.env.DATABASE_URL},()=>{
 assert.equal(process.env.DATABASE_URL,'postgresql://postgres:test-only@localhost:5432/lease_integration');
 const result=spawnSync('bash',[new URL('../'+nativeReplay,import.meta.url).pathname],{encoding:'utf8',timeout:60000});assert.equal(result.status,0,result.stderr||String(result.error||''));assert.match(result.stdout,/FORECAST_CALIBRATION_LINEAGE_POSTGRES17_PROVEN/);
});
