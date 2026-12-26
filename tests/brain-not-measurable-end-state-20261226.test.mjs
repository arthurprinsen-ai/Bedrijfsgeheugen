import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isSourceQualifiedSocialSnapshot,verifiedSocialWindowAck} from '../supabase/functions/_shared/social-learning-window-ack.mjs';
import {tagDuePostsWithObservedWindows} from '../supabase/functions/_shared/social-learning-due-evidence.mjs';
import {runEvaluation} from '../netlify/functions/social-learning-evaluate.mjs';
const sql=readFileSync(new URL('../supabase/migrations/20261226190000_not_measurable_end_state_v1.sql',import.meta.url),'utf8');
const urn='urn:li:share:7541443874309750784',postId='linkedin-personal:7541443874309750784';
const published='2026-12-23T10:05:32.995Z',observed='2026-12-24T12:18:22.521Z';
const snap=(over={})=>({tenantId:'canonical',postId,source:'composio-linkedin',dataQuality:'OBSERVED_PARTIAL_SCOPE',
  sourceEventId:`composio:linkedin:${urn}:2026-12-24T12:00:00.000Z`,observedAt:observed,
  metrics:{reactions:8,metric_scope:'reactions_only',views_unavailable:true},...over});
const post={postId,tenantId:'canonical',externalPostId:urn,platform:'linkedin',channelKind:'linkedin_personal',publishedAt:published,dueWindow:24};
const row=s=>({tenant_id:s.tenantId,post_id:s.postId,source:s.source,data_quality:s.dataQuality,source_event_id:s.sourceEventId,observed_at:s.observedAt,metrics:s.metrics});

test('only the exact labelled reaction total of the same personal post qualifies',()=>{
  assert.equal(isSourceQualifiedSocialSnapshot(snap(),urn),true);
  for(const bad of [
    snap({metrics:{reactions:8}}),snap({metrics:{metric_scope:'reactions_only'}}),
    snap({metrics:{reactions:8,impressions:100,metric_scope:'reactions_only'}}),
    snap({source:'windsor-linkedin-organic-company'}),
    snap({sourceEventId:'composio:linkedin:urn:li:share:999:2026-12-24T12:00:00.000Z'})
  ])assert.equal(isSourceQualifiedSocialSnapshot(bad,urn),false);
});
test('a reactions-only window is recorded with its scope and never becomes a learning',async()=>{
  const evaluations=[],learnings=[],applications=[];
  const result=await runEvaluation({now:new Date('2026-12-26T16:00:00Z'),store:{
    listDuePosts:async()=>[post],getSnapshots:async()=>[snap()],
    getCohort:async()=>[1,2,3,4,5].map(i=>({...post,postId:'p'+i,metrics:{reactions:1},observedAt:observed})),
    putEvaluation:async x=>evaluations.push(x),upsertLearning:async x=>learnings.push(x),
    reconcileApplications:async x=>applications.push(x)}});
  assert.equal(result.evaluated,1);
  assert.equal(evaluations[0].metricVector.reactions,8);
  assert.equal(evaluations[0].metricVector.impressions,null);
  assert.equal(evaluations[0].evidence.measurement_scope,'reactions_only');
  assert.equal(evaluations[0].evidence.effect_claimed,false);
  assert.equal(learnings.length,0);
  assert.equal(applications[0].verificationStatus,'INSUFFICIENT_EVIDENCE');
});
test('the window receipt keeps the scope and the hourly reader finds the observation',()=>{
  const obligation={tenant_id:'canonical',post_id:postId,window_hours:24,type:'UNVERIFIED_OR_PARTIAL_WINDOW',status:'OPEN',obligation_id:`social-snapshot:${postId}:24`};
  const ack=verifiedSocialWindowAck({obligation,post:{tenant_id:'canonical',post_id:postId,external_post_id:urn,published_at:published},
    evaluation:{tenant_id:'canonical',post_id:postId,window_hours:24,evaluation_id:`evaluation:${postId}:24`,observed_at:observed,metric_vector:{reactions:8}},snapshots:[row(snap())]});
  assert.equal(ack.measurement_scope,'reactions_only');
  assert.equal(tagDuePostsWithObservedWindows([post],[row(snap())])[0].hasWindowSnapshot,true);
});
const part=(a,b)=>sql.slice(sql.indexOf(a),sql.indexOf(b,sql.indexOf(a)));
const windows=part('create or replace function public.powerhouse_close_unmeasurable_windows_v1','revoke all on function public.powerhouse_close_unmeasurable_windows_v1');
const forecasts=part('create or replace function public.powerhouse_close_untestable_forecasts_v1','revoke all on function public.powerhouse_close_untestable_forecasts_v1');
test('a window only ends as not measurable without any value, evaluation or recent date',()=>{
  assert.match(windows,/due_at < p_now-interval '8 days'/);
  assert.match(windows,/not exists \(\s*select 1 from public\.social_learning_evaluations/);
  assert.match(windows,/not exists \(\s*select 1 from public\.social_metric_snapshots/);
  assert.doesNotMatch(windows,/MISSING_CREDENTIAL|MEASUREMENT_VERIFIED|FULFILLED/);
  assert.match(windows,/'measurement_proven',false,'learning_proven',false/);
});
test('contact inside the forecast period, or without a date, keeps the forecast open',()=>{
  assert.match(forecasts,/c\.contact_day is null or c\.contact_day between/);
  assert.match(forecasts,/f\.horizon_end < p_today-7/);
  assert.doesNotMatch(forecasts,/insert into public\.powerhouse_forecast_calibration|'missed'|brier/i);
});
test('no new scheduler, table or public access',()=>{
  assert.doesNotMatch(sql,/cron\.schedule|create\s+table|create\s+trigger|drop\s+/i);
  assert.equal(/grant[^;]*\b(anon|authenticated)\b/i.test(sql),false);
});
