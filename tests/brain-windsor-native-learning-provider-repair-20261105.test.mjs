import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildVerifiedCompanyMetricSnapshots} from '../supabase/functions/_shared/linked-company-analytics.mjs';

const urn='urn:li:share:7523338311717965825';
const org='18234216';
const now=new Date('2026-11-05T10:10:00Z');
const proof={tenant_id:'canonical',channel:'linkedin_company',status:'LIVE_PROVEN',
  external_id:urn,live_proven_at:'2026-11-03T11:00:33Z',
  evidence:{provider_truth_verified:true,author_urn:'urn:li:organization:'+org,
    linkedin_readback:{id:urn,author:'urn:li:organization:'+org}}};
const post={tenant_id:'bedrijfsgeheugen',post_id:'linkedin-company:'+urn,
  external_post_id:urn,platform:'linkedin',channel_kind:'linkedin_company',
  published_at:'2026-11-03T11:00:33Z'};
const native={tenant_id:'bedrijfsgeheugen',metric_date:'2026-11-03',
  source_key:'linkedin_company_post:'+urn,quality:'PROVIDER_OBSERVED_UNLINKED',
  source_observed_at:'2026-11-05T10:01:44Z',
  metrics:{share_impression_count:4,share_like_count:0,share_comment_count:0,share_clicks_count:0},
  evidence:{source:'linkedin_organic',provider:'windsor.ai',account:org,
    post_id:urn,share_id:urn.split(':').at(-1),
    share_url:'https://www.linkedin.com/feed/update/'+urn,
    provider_metric_date:'2026-11-03'}};
const verify=(source=native,real=proof,registered=post,clock=now)=>
  buildVerifiedCompanyMetricSnapshots({observations:[source],publicationProofs:[real],
    ownedPosts:[registered],now:clock,max:5});

test('exact real native Windsor provider schema joins to original provider-proven company post',()=>{
 const [row]=verify();
 assert.ok(row);
 assert.equal(row.tenant_id,'bedrijfsgeheugen');
 assert.equal(row.post_id,post.post_id);
 assert.equal(row.metrics.impressions,4);
 assert.equal(row.metrics.likes,0);
 assert.equal(row.metrics.comments,0);
 assert.equal(row.metrics.clicks,0);
 assert.equal(row.metrics.provider_organization_urn,'urn:li:organization:'+org);
 assert.equal(row.metrics.independent_proof,'EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT');
 assert.equal(row.data_quality,'PROVIDER_OBSERVED_LINKED');
 assert.equal(row.source_event_id,'windsor:linkedin-company:'+urn+':2026-11-03');
 assert.equal(Object.hasOwn(row.metrics,'paid_revenue'),false);
});

test('native schema refuses an account, provider, author, post, URL or date spoof',()=>{
 const bad=[
  {...native,evidence:{...native.evidence,account:'999999'}},
  {...native,evidence:{...native.evidence,provider:'unknown'}},
  {...native,evidence:{...native.evidence,share_id:'wrong'}},
  {...native,evidence:{...native.evidence,share_url:'https://example.com/post'}},
  {...native,evidence:{...native.evidence,post_id:'urn:li:share:0000000000000000000'}},
  {...native,evidence:{...native.evidence,provider_metric_date:'invalid'}},
  {...native,metrics:{...native.metrics,share_impression_count:null}},
  {...native,quality:'ESTIMATED'},
  {...native,source_key:'linkedin_company_post:another'}
 ];
 for(const candidate of bad)assert.deepEqual(verify(candidate),[]);
 assert.deepEqual(verify(native,{...proof,evidence:{...proof.evidence,author_urn:'urn:li:organization:other'}}),[]);
 assert.deepEqual(verify(native,{...proof,status:'PUBLISHED'}),[]);
 assert.deepEqual(verify(native,proof,{...post,channel_kind:'linkedin_personal'}),[]);
 assert.deepEqual(verify({...native,source_observed_at:'2026-11-01T09:42:39Z'}),[]);
});

test('same original six-hour observer and provider readback remain exclusive',async()=>{
 const runtime=await readFile(new URL('../supabase/functions/bg-social-metrics-sync/index.ts',import.meta.url),'utf8');
 const bridge=await readFile(new URL('../supabase/functions/_shared/linked-company-analytics.mjs',import.meta.url),'utf8');
 assert.match(runtime,/buildVerifiedCompanyMetricSnapshots/);
 assert.match(runtime,/async function reconcileCompanyMetricEvidence/);
 assert.match(runtime,/onConflict:'tenant_id,source_event_id'/);
 assert.match(bridge,/native\&\&\(meta\.share_id!==urn\.split/);
 assert.doesNotMatch(bridge,/cron\.schedule|fetch\(|provider_create|post_social|openart/i);
});

const freshUrn='urn:li:share:7524367540987301888';
const freshNow=new Date('2026-11-09T13:00:00Z');
const freshProof={...proof,external_id:freshUrn,live_proven_at:'2026-11-06T07:10:19Z',
 evidence:{...proof.evidence,linkedin_readback:{id:freshUrn,author:'urn:li:organization:'+org}}};
const freshPost={...post,post_id:'linkedin-company:'+freshUrn,external_post_id:freshUrn,
 published_at:'2026-11-06T07:10:19Z'};
const freshSource={tenant_id:'bedrijfsgeheugen',metric_date:'2026-11-08',
 source_key:'linkedin_company_post:'+freshUrn,quality:'PROVIDER_OBSERVED',
 source_observed_at:'2026-11-08T14:27:03Z',
 evidence:{account:org,provider:'windsor.ai',connector:'linkedin_organic',
   post_identity:'PROVIDER_OBSERVED_UNLINKED',provider_date:'2026-11-06'},
 metrics:{date:'2026-11-06',post_id:freshUrn,share_id:freshUrn.split(':').at(-1),
   share_url:'https://www.linkedin.com/feed/update/'+freshUrn,
   share_impression_count:183,share_like_count:1,share_comment_count:0,
   share_clicks_count:0,share_video_views:0}};
const fresh=(src=freshSource,p=freshProof,post=freshPost)=>
 buildVerifiedCompanyMetricSnapshots({observations:[src],publicationProofs:[p],
  ownedPosts:[post],now:freshNow,max:5});

test('8 Nov real staged Windsor provider format transfers into same original company learning snapshot',()=>{
 const [s]=fresh();assert.ok(s);
 assert.equal(s.post_id,freshPost.post_id);
 assert.equal(s.metrics.impressions,183);
 assert.equal(s.metrics.source_quality_before_link,'PROVIDER_OBSERVED');
 assert.equal(s.source_event_id,'windsor:linkedin-company:'+freshUrn+':2026-11-08');
 assert.equal(s.metrics.independent_proof,'EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT');
 assert.equal(Object.hasOwn(s.metrics,'revenue'),false);
});
test('8 Nov staged provider format rejects unlinked identity, wrong author, mismatched post URL/date and estimates',()=>{
 const cases=[
 {...freshSource,quality:'ESTIMATED'},
 {...freshSource,evidence:{...freshSource.evidence,post_identity:'LINKED_UNVERIFIED'}},
 {...freshSource,evidence:{...freshSource.evidence,account:'1111111'}},
 {...freshSource,evidence:{...freshSource.evidence,provider:'some-other-provider'}},
 {...freshSource,evidence:{...freshSource.evidence,provider_date:'2026-10-01'}},
 {...freshSource,metrics:{...freshSource.metrics,share_id:'bad'}},
 {...freshSource,metrics:{...freshSource.metrics,share_url:'https://example.org/false'}},
 {...freshSource,metrics:{...freshSource.metrics,date:'2026-11-01'}},
 {...freshSource,metrics:{...freshSource.metrics,share_impression_count:null}},
 {...freshSource,source_key:'linkedin_company_post:unrelated'}
 ];
 for(const invalid of cases)assert.deepEqual(fresh(invalid),[]);
 assert.deepEqual(fresh(freshSource,{...freshProof,evidence:{...freshProof.evidence,provider_truth_verified:false}}),[]);
 assert.deepEqual(fresh(freshSource,freshProof,{...freshPost,channel_kind:'linkedin_personal'}),[]);
});
test('original six-hour social sync accepts verified staging quality but treats missing company handoff as incomplete',async()=>{
 const runtime=await readFile(new URL('../supabase/functions/bg-social-metrics-sync/index.ts',import.meta.url),'utf8');
 assert.match(runtime,/\.in\('quality',\['PROVIDER_OBSERVED_UNLINKED','PROVIDER_OBSERVED'\]\)/);
 assert.match(runtime,/companyHandoffOk/);
 assert.match(runtime,/company_learning_handoff_ok/);
 assert.doesNotMatch(runtime,/cron\.schedule/);
});


// Original experimental handoff SLA: a cron success or one old matched post must
// never hide a different overdue real, provider-proven experiment variant.
import {evaluateCompanyExperimentHandoffs} from '../supabase/functions/_shared/linked-company-analytics.mjs';
const oldApp={tenant_id:'bedrijfsgeheugen',application_role:'ORIGINAL_EXPERIMENT_VARIANT_PROVIDER_PROVEN',
 application_id:'app:nov6',post_id:freshPost.post_id,learning_id:'li-lus:linkedin_company:hook_type:contrarian_observation',
 verification_status:'PROVIDER_METRICS_OBSERVED_NO_CONTROL'};
const validatedSnapshot=()=>fresh()[0];
const validEvaluation={tenant_id:'bedrijfsgeheugen',post_id:freshPost.post_id,
 evidence:{application_id:oldApp.application_id,source_event_id:validatedSnapshot().source_event_id,causal_improvement_verified:false},
 metric_vector:{metric_scope:'DESCRIPTIVE_EXPOSURE_NOT_CAUSAL_LIFT'}};
const evaluate=(opts={})=>evaluateCompanyExperimentHandoffs({
 applications:[oldApp],ownedPosts:[freshPost],snapshots:[validatedSnapshot()],
 evaluations:[validEvaluation],now:new Date('2026-11-09T13:00:00Z'),...opts});
test('original experiment 183 impressions -> exact independent evaluation is verified only descriptively',()=>{
 const report=evaluate();
 assert.equal(report.state,'VERIFIED_WITH_PENDING');
 assert.equal(report.evaluated_count,1);
 assert.equal(report.overdue_count,0);
 assert.equal(report.causal_improvement_proven,false);
});
test('one old successful snapshot cannot hide a different provider-proven post missing metrics at 78h',()=>{
 const another={...freshPost,post_id:'different',external_post_id:'urn:li:share:7524731986603798528',
  published_at:'2026-11-07T07:18:29Z'};
 const a2={...oldApp,application_id:'app:nov7',post_id:'different',
  verification_status:'EXECUTED_PROVIDER_PROVEN_EFFECT_NOT_YET_MEASURED'};
 const report=evaluate({applications:[oldApp,a2],ownedPosts:[freshPost,another],
  now:new Date('2026-11-11T13:00:00Z')});
 assert.equal(report.state,'HANDOFF_OVERDUE');
 assert.equal(report.overdue_count,1);
 assert.equal(report.stages.find(x=>x.application_id==='app:nov7').state,'PROVIDER_METRIC_HANDOFF_OVERDUE');
});
test('missing independent BRAIN evaluation after 84h is a typed overdue handoff',()=>{
 const report=evaluate({evaluations:[],now:new Date('2026-11-10T13:00:00Z')});
 assert.equal(report.stages[0].state,'BRAIN_EVALUATION_HANDOFF_OVERDUE');
 assert.equal(report.state,'HANDOFF_OVERDUE');
});
test('false provider author, wrong post or wrong evaluation receipt cannot satisfy experiment closure',()=>{
 for(const changed of [{data_quality:'UNVERIFIED'},
  {metrics:{...validatedSnapshot().metrics,provider_post_urn:'urn:li:share:1234567890123456'}},
  {metrics:{...validatedSnapshot().metrics,independent_proof:'UNPROVEN'}}]){
  const report=evaluate({snapshots:[{...validatedSnapshot(),...changed}],now:new Date('2026-11-10T13:00:00Z')});
  assert.equal(report.overdue_count,1);
  assert.equal(report.stages[0].state,'PROVIDER_METRIC_HANDOFF_OVERDUE');
 }
 const wrong={...validEvaluation,evidence:{...validEvaluation.evidence,source_event_id:'wrong'}};
 assert.equal(evaluate({evaluations:[wrong],now:new Date('2026-11-10T13:00:00Z')}).overdue_count,1);
});
test('provider analytics immature within 78 hours remains pending, not fake green or false red',()=>{
 const report=evaluate({applications:[{...oldApp,verification_status:'EXECUTED_PROVIDER_PROVEN_EFFECT_NOT_YET_MEASURED'}],
  snapshots:[],evaluations:[],now:new Date('2026-11-07T12:00:00Z')});
 assert.equal(report.state,'VERIFIED_WITH_PENDING');
 assert.equal(report.pending_count,1);
 assert.equal(report.overdue_count,0);
});
test('existing original six-hour runtime has a per-experiment handoff health veto, no added scheduler',async()=>{
 const runtime=await readFile(new URL('../supabase/functions/bg-social-metrics-sync/index.ts',import.meta.url),'utf8');
 assert.match(runtime,/auditCompanyExperimentHandoffs/);
 assert.match(runtime,/company_experiment_handoff:companyExperimentHandoff/);
 assert.match(runtime,/HANDOFF_OVERDUE','EXPERIMENT_HANDOFF_READ_ERROR'/);
 assert.doesNotMatch(runtime,/cron\.schedule|createClient\(.+other/);
});


test('later Windsor observation cannot invalidate an already exact original prior BRAIN evaluation',()=>{
 const earlier=validatedSnapshot();
 const newer={...earlier,observed_at:'2026-11-10T01:00:00Z',
  source_event_id:'windsor:linkedin-company:'+freshUrn+':2026-11-10'};
 const report=evaluate({snapshots:[earlier,newer],now:new Date('2026-11-10T13:00:00Z')});
 assert.equal(report.state,'VERIFIED_WITH_PENDING');
 assert.equal(report.overdue_count,0);
 assert.equal(report.newer_sample_waiting_count,1);
 assert.equal(report.stages[0].state,'WAITING_BRAIN_REFRESH');
 assert.equal(report.stages[0].source_event_id,earlier.source_event_id);
 assert.equal(report.stages[0].newest_provider_event_id,newer.source_event_id);
 assert.equal(report.stages[0].newest_provider_event_evaluated,false);
});
test('genuinely unconsumed newer provider source matures into original BRAIN refresh due',()=>{
 const earlier=validatedSnapshot();
 const newer={...earlier,observed_at:'2026-11-10T01:00:00Z',
  source_event_id:'windsor:linkedin-company:'+freshUrn+':2026-11-10'};
 const report=evaluate({snapshots:[earlier,newer],now:new Date('2026-11-14T13:00:00Z')});
 assert.equal(report.overdue_count,1);
 assert.equal(report.stages[0].state,'BRAIN_REFRESH_HANDOFF_OVERDUE');
 assert.equal(report.state,'HANDOFF_OVERDUE');
});

const verifiedObservationFixture=()=>{
 const ownedPost={tenant_id:'bedrijfsgeheugen',post_id:'synthetic-company-post',
  external_post_id:'urn:li:share:1000000000000000001',platform:'linkedin',
  channel_kind:'linkedin_company',published_at:'2000-01-01T08:00:00Z'};
 const application={tenant_id:'bedrijfsgeheugen',post_id:ownedPost.post_id,
  application_id:'synthetic-verified-application',learning_id:'synthetic-learning',
  application_role:'ORIGINAL_EXPERIMENT_VARIANT_PROVIDER_PROVEN',
  verification_status:'VERIFIED',actual_effect:0};
 const snapshot={tenant_id:'bedrijfsgeheugen',post_id:ownedPost.post_id,
  source:'windsor-linkedin-company',data_quality:'PROVIDER_OBSERVED_LINKED',
  source_event_id:'synthetic-company-observation:2000-01-04',observed_at:'2000-01-04T08:00:00Z',
  metrics:{impressions:12,provider_organization_urn:'urn:li:organization:'+org,
   provider_post_urn:ownedPost.external_post_id,
   independent_proof:'EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT'}};
 const evaluation={tenant_id:'bedrijfsgeheugen',post_id:ownedPost.post_id,
  evidence:{application_id:application.application_id,source_event_id:snapshot.source_event_id,
   causal_improvement_verified:false},
  metric_vector:{metric_scope:'DESCRIPTIVE_EXPOSURE_NOT_CAUSAL_LIFT'}};
 return {applications:[application],ownedPosts:[ownedPost],snapshots:[snapshot],
  evaluations:[evaluation],now:new Date('2000-01-06T08:00:00Z')};
};

test('VERIFIED applications retain their effect while acknowledging the newest exact descriptive receipt',()=>{
 for(const effect of [0,0.25]){
  const input=verifiedObservationFixture();
  input.applications[0].actual_effect=effect;
  const before=structuredClone(input);
  const report=evaluateCompanyExperimentHandoffs(input);
  assert.equal(report.stages[0].state,'EVALUATED_DESCRIPTIVE_NO_CAUSAL_LIFT');
  assert.equal(report.stages[0].newest_provider_event_evaluated,true);
  assert.equal(report.evaluated_count,1);
  assert.equal(report.overdue_count,0);
  assert.equal(report.causal_improvement_proven,false);
  assert.deepEqual(input,before);
 }
});

test('VERIFIED status cannot replace an exact application, post, tenant and descriptive source receipt',()=>{
 const original=verifiedObservationFixture().evaluations[0];
 const invalid=[null,{...original,tenant_id:'another-tenant'},
  {...original,post_id:'another-post'},
  {...original,evidence:{...original.evidence,application_id:'another-application'}},
  {...original,evidence:{...original.evidence,source_event_id:'another-event'}},
  {...original,evidence:{...original.evidence,causal_improvement_verified:true}},
  {...original,metric_vector:{metric_scope:'CAUSAL_LIFT'}}];
 for(const receipt of invalid){
  const input=verifiedObservationFixture();
  input.evaluations=receipt?[receipt]:[];
  const report=evaluateCompanyExperimentHandoffs(input);
  assert.equal(report.stages[0].state,'BRAIN_EVALUATION_HANDOFF_OVERDUE');
  assert.equal(report.evaluated_count,0);
  assert.equal(report.causal_improvement_proven,false);
 }
});

test('VERIFIED receipt still requires authentic company provider metrics inside the original observation window',()=>{
 const original=verifiedObservationFixture().snapshots[0];
 const invalid=[{...original,tenant_id:'another-tenant'},
  {...original,source:'another-provider'}, {...original,data_quality:'UNVERIFIED'},
  {...original,metrics:{...original.metrics,provider_organization_urn:'urn:li:organization:1000000000000000000'}},
  {...original,metrics:{...original.metrics,provider_post_urn:'urn:li:share:1000000000000000002'}},
  {...original,metrics:{...original.metrics,independent_proof:'UNPROVEN'}},
  {...original,metrics:{...original.metrics,impressions:null}},
  {...original,observed_at:'2000-01-01T09:00:00Z'},
  {...original,observed_at:'2000-01-10T08:00:00Z'}];
 for(const snapshot of invalid){
  const input=verifiedObservationFixture();
  input.snapshots=[snapshot];
  const report=evaluateCompanyExperimentHandoffs(input);
  assert.equal(report.stages[0].state,'PROVIDER_METRIC_HANDOFF_OVERDUE');
  assert.equal(report.evaluated_count,0);
 }
});

test('VERIFIED with only an older exact receipt still awaits the newest source and becomes overdue',()=>{
 const input=verifiedObservationFixture();
 const newer={...input.snapshots[0],source_event_id:'synthetic-company-observation:2000-01-06',
  observed_at:'2000-01-06T08:00:00Z'};
 input.snapshots.push(newer);
 for(const [clock,state] of [['2000-01-06T12:00:00Z','WAITING_BRAIN_REFRESH'],
  ['2000-01-10T12:00:00Z','BRAIN_REFRESH_HANDOFF_OVERDUE']]){
  const report=evaluateCompanyExperimentHandoffs({...input,now:new Date(clock)});
  assert.equal(report.stages[0].state,state);
  assert.equal(report.stages[0].newest_provider_event_evaluated,false);
  assert.equal(report.evaluated_count,0);
 }
});

test('an exact descriptive receipt cannot acknowledge insufficient or unknown application verification',()=>{
 for(const status of ['INSUFFICIENT_EVIDENCE','UNKNOWN','']){
  const input=verifiedObservationFixture();
  input.applications[0].verification_status=status;
  const report=evaluateCompanyExperimentHandoffs(input);
  assert.equal(report.stages[0].state,'ORIGINAL_APPLICATION_ACK_OVERDUE');
  assert.equal(report.evaluated_count,0);
 }
});
