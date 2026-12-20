import test from 'node:test';
import assert from 'node:assert/strict';
import {memberTotals} from '../supabase/functions/bg-social-metrics-sync/member-analytics.mjs';
const account={author:'urn:li:person:T8UqT3sdWD',id:'bound',user_id:'owner',scopes:['r_member_postAnalytics']};
const post={tenant_id:'canonical',post_id:'linkedin-personal:123',channel_kind:'linkedin_personal',external_post_id:'urn:li:share:123'};
const row={targetEntity:{share:post.external_post_id},count:0,metricType:'COMMENT'};
const ok=(...elements)=>({status:200,data:{elements}});
test('reject unbound or ungranted before provider call',async()=>{
  let calls=0;
  for(const [a,p] of [[{scopes:[]},{}],[{author:'other'},{}],[{},{post_id:'linkedin-personal:999'}],[{},{channel_kind:'linkedin_company'}],[{},{tenant_id:'x'}]]){
    assert.deepEqual((await memberTotals({...account,...a},{...post,...p},()=>calls++)).metrics,{});
  }
  assert.equal(calls,0);
});
test('exact personal lifetime totals preserve measured zero',async()=>{
  const seen=[];
  const result=await memberTotals(account,post,b=>{
    seen.push([b.method,b.endpoint,b.connected_account_id,b.user_id]);
    return b.endpoint.includes('IMPRESSION')?ok({...row,count:121,metricType:{'com.linkedin.adsexternalapi.memberanalytics.v1.CreatorPostAnalyticsMetricTypeV1':'IMPRESSION'}}):ok(row);
  });
  assert.equal(seen.length,2);
  for(const [method,url,id,user] of seen){
    assert.deepEqual([method,id,user],['GET','bound','owner']);
    assert.ok(url.includes('entity=(share:urn%3Ali%3Ashare%3A123)')&&url.endsWith('aggregation=TOTAL'));
  }
  assert.deepEqual(result,{state:'OBSERVED',metrics:{comments:0,impressions:121}});
});
test('reject missing, malformed, denied, ambiguous and mismatched observations',async()=>{
  for(const v of [ok(),ok(row,row),{...ok(row),status:403},ok({...row,targetEntity:{share:'urn:li:share:124'}}),ok({...row,dateRange:{}}),ok({...row,count:null}),ok({...row,count:-1}),ok({...row,count:'0'}),ok({...row,metricType:'REACTION'})])
    assert.deepEqual((await memberTotals(account,post,()=>v)).metrics,{});
});
test('a failed impression never erases a comment or implies zero impressions',async()=>{
  assert.deepEqual(await memberTotals(account,post,b=>{
    if(b.endpoint.includes('IMPRESSION'))throw Error('timeout');
    return ok(row);
  }),{state:'PARTIAL',metrics:{comments:0}});
});
