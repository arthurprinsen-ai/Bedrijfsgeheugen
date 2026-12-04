import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {verifiedSocialWindowAck,isSourceQualifiedSocialSnapshot,selectQualifiedSocialCohortSnapshot} from '../supabase/functions/_shared/social-learning-window-ack.mjs';
import {runScheduledTenants,runEvaluation} from '../netlify/functions/social-learning-evaluate.mjs';

const postId='6aaa57852bae7e96e951773d';
const tenantId='canonical';
const published='2026-09-16T08:47:02.523Z';
const observed='2026-09-18T10:58:21.308Z';
const post={tenant_id:tenantId,post_id:postId,external_post_id:postId,published_at:published};
const obligation={tenant_id:tenantId,obligation_id:'social-snapshot:'+postId+':48',
  post_id:postId,type:'UNVERIFIED_OR_PARTIAL_WINDOW',window_hours:48,status:'OPEN'};
const evaluation={tenant_id:tenantId,evaluation_id:'evaluation:'+postId+':48',
  post_id:postId,window_hours:48,observed_at:observed,
  metric_vector:{impressions:1963,reach:1450,likes:4,comments:0}};
const snap={tenant_id:tenantId,post_id:postId,source:'buffer',data_quality:'OBSERVED',
  observed_at:observed,source_event_id:'buffer:'+postId+':2026-09-18T10:58:21.308Z',
  metrics:{Impressions:1963,Reach:1450,likes:4,comments:0}};
const verify=(args={})=>verifiedSocialWindowAck({
  obligation,post,evaluation,snapshots:[snap],...args});

test('exact native historical provider observation + original evaluated window receives measurement ACK only',()=>{
  const result=verify();
  assert.equal(result.status,'MEASUREMENT_VERIFIED');
  assert.equal(result.source_event_id,snap.source_event_id);
  assert.equal(result.evaluation_id,evaluation.evaluation_id);
  assert.equal(result.no_causal_uplift_claim,true);
  assert.equal(result.no_social_republish,true);
});

test('never ACK a partial, unobserved, wrong-age, wrong-tenant or fake post ID window',()=>{
  assert.equal(verify({snapshots:[{...snap,data_quality:'OBSERVED_PARTIAL_SCOPE'}]}),null);
  assert.equal(verify({snapshots:[]}),null);
  assert.equal(verify({snapshots:[{...snap,observed_at:'2026-10-15T10:58:21.308Z'}]}),null);
  assert.equal(verify({snapshots:[{...snap,source_event_id:'buffer:unrelated:2026-09-18'}]}),null);
  assert.equal(verify({post:{...post,external_post_id:'unrelated'}}),null);
  assert.equal(verify({evaluation:{...evaluation,tenant_id:'other-tenant'}}),null);
  assert.equal(verify({evaluation:{...evaluation,evaluation_id:'unrelated-eval'}}),null);
  assert.equal(verify({obligation:{...obligation,status:'MEASUREMENT_VERIFIED'}}),null);
});

test('all provider and evaluation metric values must agree; zero is valid observed value, null is not',()=>{
  assert.equal(verify({snapshots:[{...snap,metrics:{...snap.metrics,likes:7}}]}),null);
  assert.equal(verify({evaluation:{...evaluation,metric_vector:{likes:0}},
    snapshots:[{...snap,metrics:{likes:0}}]}).status,'MEASUREMENT_VERIFIED');
  assert.equal(verify({evaluation:{...evaluation,metric_vector:{impressions:null,likes:null}},
    snapshots:[{...snap,metrics:{likes:null}}]}),null);
  assert.equal(verify({snapshots:[{...snap,data_quality:'PROVIDER_OBSERVED_LINKED'}]}),null);
});

test('one ORIGINAL tenant-scoped hourly executor calls existing store ACK and duplicate obligation cannot reopen',async()=>{
  const edge=await readFile(new URL('../supabase/functions/social-learning-store/index.ts',import.meta.url),'utf8');
  const evaluator=await readFile(new URL('../netlify/functions/social-learning-evaluate.mjs',import.meta.url),'utf8');
  const client=await readFile(new URL('../netlify/functions/_social-learning-store.mjs',import.meta.url),'utf8');
  const agent=await readFile(new URL('../platform/agents/agent-team.mjs',import.meta.url),'utf8');
  assert.match(edge,/verifiedSocialWindowAck/);
  assert.match(edge,/if\(action==='reconcile_verified_obligations'\)/);
  assert.match(edge,/onConflict:'tenant_id,obligation_id',ignoreDuplicates:true/);
  assert.match(edge,/const oldPages=Math.max\(1,Math.ceil\(olderCount\/20\)\)/);
  assert.match(edge,/query\(\)\.range\(0,29\)/);
  assert.match(edge,/query\(\)\.range\(30\+oldPage\*20,49\+oldPage\*20\)/);
  assert.match(edge,/\.eq\('status','OPEN'\)\.select\('obligation_id'\)/);
  assert.match(client,/reconcileVerifiedObligations:.*reconcile_verified_obligations/);
  assert.match(evaluator,/const receipts=store.reconcileVerifiedObligations/);
  assert.match(evaluator,/schedule:'@hourly'/);
  assert.match(agent,/reconcile-original-provider-window-and-evaluation-receipt/);
  assert.doesNotMatch(edge,/cron\.schedule|provider_create|publish_post|buffer\.com\/api/i);
});

test('original hourly social agent executes ACK reconciliation after the same tenant evaluation, no new scheduler',async()=>{
  const calls=[];
  const run=await runScheduledTenants({tenants:['canonical','bedrijfsgeheugen'],
    now:new Date('2026-11-10T10:00:00Z'),storeFactory:({tenantId})=>({
      listDuePosts:async()=>{calls.push(tenantId+':due');return [];},
      reconcileVerifiedObligations:async()=>{calls.push(tenantId+':ack');return {checked:8,resolved:2};}
    })});
  assert.equal(run.healthy,true);
  assert.equal(run.tenants.length,2);
  assert.deepEqual(calls.sort(),['bedrijfsgeheugen:ack','bedrijfsgeheugen:due','canonical:ack','canonical:due']);
  assert.ok(run.tenants.every(x=>x.obligationReceiptsResolved===2));
});

test('one failed tenant source/ACK does not erase the other original tenant receipt',async()=>{
  const run=await runScheduledTenants({tenants:['canonical','bedrijfsgeheugen'],
    now:new Date('2026-11-10T10:00:00Z'),storeFactory:({tenantId})=>({
      listDuePosts:async()=>[],
      reconcileVerifiedObligations:async()=>{
        if(tenantId==='canonical')throw Error('SOURCE_TRUNCATED');
        return {checked:2,resolved:1};
      }
    })});
  assert.equal(run.healthy,false);
  assert.equal(run.totals.failedTenantScopes,1);
  assert.equal(run.tenants.find(x=>x.tenantId==='bedrijfsgeheugen').obligationReceiptsResolved,1);
});

test('verified LinkedIn company Windsor provider-linked observation is consumed only with exact author and post proof',()=>{
  const linked={...snap,source:'windsor-linkedin-company',
    data_quality:'PROVIDER_OBSERVED_LINKED',
    source_event_id:'windsor:linkedin-company:'+postId+':2026-09-18',
    metrics:{impressions:1963,reach:1450,likes:4,comments:0,
      scope:'company_post_analytics',provider_post_urn:postId,
      provider_organization_urn:'urn:li:organization:18234216',
      independent_proof:'EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT',
      source_quality_before_link:'PROVIDER_OBSERVED'}};
  assert.equal(verify({snapshots:[linked]})?.status,'MEASUREMENT_VERIFIED');
  assert.equal(verify({snapshots:[{...linked,metrics:{...linked.metrics,provider_post_urn:'other'}}]}),null);
  assert.equal(verify({snapshots:[{...linked,metrics:{...linked.metrics,provider_organization_urn:'other'}}]}),null);
  assert.equal(verify({snapshots:[{...linked,metrics:{...linked.metrics,independent_proof:'UNVERIFIED'}}]}),null);
  assert.equal(verify({snapshots:[{...linked,source_event_id:'windsor:linkedin-company:other:2026-09-18'}]}),null);
  assert.equal(verify({post:{...post,external_post_id:'other'}}),null);
  assert.equal(verify({snapshots:[{...linked,source:'composio-linkedin'}]}),null);
  assert.equal(verify({snapshots:[{...linked,data_quality:'OBSERVED_PARTIAL_SCOPE'}]}),null);
  assert.equal(verify({snapshots:[{...linked,observed_at:'2026-09-30T10:58:21.308Z'}]}),null);
  assert.equal(verify({snapshots:[{...linked,metrics:{...linked.metrics,impressions:123}}]}),null);
});

test('observed metadata with an empty, null or textual-only metric payload cannot be counted as a post measurement',()=>{
  const baseline={...snap,metrics:{}};
  assert.equal(isSourceQualifiedSocialSnapshot(baseline,postId),false);
  assert.equal(isSourceQualifiedSocialSnapshot({...baseline,metrics:{likes:null}},postId),false);
  assert.equal(isSourceQualifiedSocialSnapshot({...baseline,metrics:{reach:'unknown'}},postId),false);
  assert.equal(isSourceQualifiedSocialSnapshot({...baseline,metrics:{Reach:0}},postId),true);
  assert.equal(isSourceQualifiedSocialSnapshot({...baseline,metrics:{Impressions:1963}},postId),true);
  assert.equal(isSourceQualifiedSocialSnapshot({...baseline,data_quality:'OBSERVED_PARTIAL_SCOPE',metrics:{Impressions:1963}},postId),false);
  assert.equal(verifiedSocialWindowAck({obligation,post,evaluation,snapshots:[baseline]}),null);
});

test('original hourly evaluator does not report an empty snapshot as completed or create a null-only evaluation',async()=>{
  const calls=[];
  const due={tenantId,postId,publishedAt:published,externalPostId:postId,dueWindow:48,hasWindowSnapshot:true};
  const store={
    listDuePosts:async()=>[due],
    getSnapshots:async()=>[{...snap,metrics:{},dataQuality:'OBSERVED'}],
    recordObligation:async o=>calls.push(o),
    putEvaluation:async()=>{throw Error('EMPTY_EVALUATION_MUST_NOT_BE_WRITTEN');}
  };
  const result=await runEvaluation({store,now:new Date('2026-11-12T12:00:00Z'),maxDuePosts:1});
  assert.equal(result.attempted,1);
  assert.equal(result.evaluated,0);
  assert.equal(result.missedObligations,1);
  assert.equal(calls.length,1);
  assert.equal(calls[0].type,'UNVERIFIED_OR_PARTIAL_WINDOW');
});

test('cohort evidence excludes partial, mismatched, null-only and out-of-window metrics without changing the 6h gate',()=>{
  const providerId='urn:li:share:7526178124292718592';
  const candidate={tenant_id:'bedrijfsgeheugen',post_id:'company:'+providerId,
    external_post_id:providerId,published_at:'2026-11-11T07:04:56Z'};
  const observedAt='2026-11-12T09:30:00Z';
  const valid={tenant_id:candidate.tenant_id,post_id:candidate.post_id,source:'windsor-linkedin-company',
    data_quality:'PROVIDER_OBSERVED_LINKED',observed_at:observedAt,
    source_event_id:'windsor:linkedin-company:'+providerId+':2026-11-12',
    metrics:{impressions:0,scope:'company_post_analytics',provider_post_urn:providerId,
      provider_organization_urn:'urn:li:organization:18234216',
      independent_proof:'EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT',
      source_quality_before_link:'PROVIDER_OBSERVED'}};
  const pick=(snapshots,post=candidate,windowHours=24)=>
    selectQualifiedSocialCohortSnapshot({post,snapshots,windowHours,toleranceHours:6});
  assert.equal(pick([valid])?.source_event_id,valid.source_event_id);
  assert.equal(pick([{...valid,data_quality:'OBSERVED_PARTIAL_SCOPE'}]),null);
  assert.equal(pick([{...valid,tenant_id:'canonical'}]),null);
  assert.equal(pick([{...valid,post_id:'different'}]),null);
  assert.equal(pick([{...valid,source_event_id:'windsor:linkedin-company:urn:li:share:7520000000000000000:2026-11-12'}]),null);
  assert.equal(pick([{...valid,metrics:{...valid.metrics,provider_post_urn:'different'}}]),null);
  assert.equal(pick([{...valid,metrics:{}}]),null);
  assert.equal(pick([{...valid,observed_at:'2026-11-12T14:12:23Z'}]),null);
  assert.equal(pick([{...valid,source:''}]),null);
  assert.equal(pick([{...valid,observed_at:'not-a-time'}]),null);
  assert.equal(pick([valid],{...candidate,external_post_id:''}),null);
  assert.equal(pick([valid],candidate,168),null);
  assert.equal(selectQualifiedSocialCohortSnapshot({post:candidate,snapshots:[valid],windowHours:24,toleranceHours:8}),null);
  assert.equal(pick([{...valid,data_quality:'OBSERVED',source:'buffer',
    metrics:{likes:0}}])?.metrics?.likes,0);
});

test('the original authenticated social-learning-store uses source-qualified cohorts, not raw latest rows',async()=>{
  const edge=await readFile(new URL('../supabase/functions/social-learning-store/index.ts',import.meta.url),'utf8');
  assert.match(edge,/selectQualifiedSocialCohortSnapshot\(\{/);
  assert.match(edge,/post:p,snapshots:byPost\.get\(p\.post_id\)/);
  assert.doesNotMatch(edge,/if\(d<=tolerance&&d<delta\)/);
});

test('the verified Social Learning mirror advances through the existing atomic Brain transition',async()=>{
 const source=await readFile(new URL('../supabase/functions/social-learning-store/index.ts',import.meta.url),'utf8');
 const reconcile=source.slice(source.indexOf("if(action==='reconcile_verified_obligations')"));
 assert.match(reconcile,/\.contains\('evidence',\{original_obligation_id:o\.obligation_id/);
 assert.match(reconcile,/mirror\.owner!=='POWERHOUSE_SOCIAL_LEARNING'/);
 assert.doesNotMatch(reconcile,/db\.from\('brain_obligations'\)\s*\.update/);
 assert.match(reconcile,/db\.rpc\('brain_transition_obligation',\{\s*p_obligation_id:mirror\.id,\s*p_expected_version:expectedVersion,\s*p_state:'FULFILLED'/);
 assert.match(reconcile,/mirrorWriteError\?\.code==='P0001'&&mirrorWriteError\.message==='STATE_VERSION_CONFLICT'\)continue/);
 assert.match(reconcile,/written\.evidence\?\.exact_source_receipt\?\.source_event_id!==originalProof\.source_event_id/);
 assert.match(reconcile,/written\.evidence\?\.exact_source_receipt\?\.evaluation_id!==originalProof\.evaluation_id/);
});
