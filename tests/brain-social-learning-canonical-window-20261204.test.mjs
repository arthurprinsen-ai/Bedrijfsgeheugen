import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { completedSocialEvaluationWindows } from '../supabase/functions/_shared/social-learning-due-evidence.mjs';

import { verifiedSocialWindowAck } from '../supabase/functions/_shared/social-learning-window-ack.mjs';

import { runScheduledTenants } from '../netlify/functions/social-learning-evaluate.mjs';

const observed={post_id:'linkedin:example',window_hours:24,metric_vector:{impressions:32}};

test('a descriptive observation leaves the original hourly window due',()=>{
  const existing=[
    {...observed,evaluation_id:'original-variant-observation:02757c'},
    {...observed,evaluation_id:'evaluation:linkedin:other:24'},
    {...observed,evaluation_id:'evaluation:linkedin:example:48'},
    {...observed,evaluation_id:'evaluation:linkedin:example:24',metric_vector:{impressions:null}}
  ];
  assert.equal(completedSocialEvaluationWindows(existing).size,0);
});

test('the exact original evaluation completes its own window, including zero observations',()=>{
  const original={...observed,evaluation_id:'evaluation:linkedin:example:24',metric_vector:{impressions:0}};
  const done=completedSocialEvaluationWindows([original,original]);
  assert.deepEqual([...done],['linkedin:example:24']);
  assert.equal(done.has('linkedin:example:48'),false);
});

test('the original due-post path reads and checks canonical evaluation IDs',()=>{
  const edge=readFileSync(new URL('../supabase/functions/social-learning-store/index.ts',import.meta.url),'utf8');
  assert.match(edge,/select\('evaluation_id,post_id,window_hours,metric_vector'\)[^\n]*\.like\('evaluation_id','evaluation:%'\)/);
  assert.match(edge,/const done=completedSocialEvaluationWindows\(evals\|\|\[\]\)/);
});

test('the original consumer accepts a historically staged Windsor source only after exact linking',()=>{
  const tenant='bedrijfsgeheugen',postId='linkedin:example',urn='urn:li:share:75000000000001';
  const publishedAt='2026-11-27T07:05:07.890Z',observedAt='2026-11-28T12:18:08.523Z';
  const identity={tenant_id:tenant,post_id:postId};
  const obligation={...identity,type:'MISSED_OBLIGATION',status:'OPEN',window_hours:24};
  const post={...identity,external_post_id:urn,published_at:publishedAt};
  const evaluation={...identity,window_hours:24,evaluation_id:'evaluation:'+postId+':24',
    observed_at:observedAt,metric_vector:{impressions:32}};
  const snapshot={...identity,observed_at:observedAt,source:'windsor-linkedin-company',
    source_event_id:'windsor:linkedin-company:'+urn+':2026-11-28',data_quality:'PROVIDER_OBSERVED_LINKED',
    metrics:{impressions:32,provider_post_urn:urn,provider_organization_urn:'urn:li:organization:18234216',
      independent_proof:'EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT',
      source_quality_before_link:'PROVIDER_OBSERVED_UNLINKED',scope:'company_post_analytics'}};
  const verify=s=>verifiedSocialWindowAck({obligation,post,evaluation,snapshots:[s]});
  assert.equal(verify(snapshot)?.status,'MEASUREMENT_VERIFIED');
  assert.equal(verify({...snapshot,data_quality:'PROVIDER_OBSERVED_UNLINKED'}),null);
  for(const [key,value] of [['provider_post_urn','other'],['provider_organization_urn','other'],
    ['independent_proof',null],['source_quality_before_link','OBSERVED_PARTIAL_SCOPE']]){
    assert.equal(verify({...snapshot,metrics:{...snapshot.metrics,[key]:value}}),null);
  }
});

test('the original hourly run reports original Brain receipts independently from window resolutions',async()=>{
  const result=await runScheduledTenants({tenants:['canonical','bedrijfsgeheugen'],
    now:new Date('2026-12-04T08:00:00Z'),
    storeFactory:({tenantId})=>({
      listDuePosts:async()=>[],
      reconcileVerifiedObligations:async()=>tenantId==='canonical'?
        {checked:3,resolved:1,brain_receipts_acknowledged:0}:
        {checked:2,resolved:1,brain_receipts_acknowledged:1}
    })});
  assert.equal(result.healthy,true);
  assert.equal(result.totals.obligationReceiptsResolved,2);
  assert.equal(result.totals.brainReceiptsAcknowledged,1);
});
