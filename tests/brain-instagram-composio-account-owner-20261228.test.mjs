import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {composioErrorText,readInstagramAccountCandidates as read,planInstagramReadFailureResume as plan} from '../supabase/functions/_shared/composio-instagram-account.mjs';

const publisher=readFileSync('supabase/functions/powerhouse-social-publisher/index.ts','utf8');
const server=routes=>{const calls=[];return {calls,fetchImpl:async url=>{const path=url.replace('https://c','');calls.push(path);
 const [status,body]=routes[path.split('?')[0]];return {ok:status<400,status,json:async()=>body};}};};
const listed=[200,{items:[{id:'ca_1',user_id:'owner-1',alias:null,status:'ACTIVE'},{id:'ca_2',user_id:'owner-2',status:'EXPIRED'},{id:'ca_3',status:'ACTIVE'}]}];

test('a configured ID unknown to this API key leads to discovery, with the owner',async()=>{
 const s=server({'/connected_accounts/other_project':[404,{}],'/connected_accounts':listed});
 assert.deepEqual(await read({apiKey:'k',explicitId:'other_project',base:'https://c',fetchImpl:s.fetchImpl}),
  {candidates:[{accountId:'ca_1',userId:'owner-1',alias:'',isDefault:false}],configuredAccountMissing:true});
});
test('a valid configured ID is the only candidate; other errors never widen the search',async()=>{
 const s=server({'/connected_accounts/ca_1':[200,{id:'ca_1',user_id:'owner-1',status:'ACTIVE'}]});
 assert.equal((await read({apiKey:'k',explicitId:'ca_1',base:'https://c',fetchImpl:s.fetchImpl})).candidates.length,1);
 assert.equal(s.calls.length,1);
 for(const [reply,error] of [[[500,{}],/ACCOUNT_READ_500/],[[200,{id:'ca_1',user_id:'o',status:'EXPIRED'}],/CONNECTION_REQUIRED/]]){
  const bad=server({'/connected_accounts/ca_1':reply});
  await assert.rejects(read({apiKey:'k',explicitId:'ca_1',base:'https://c',fetchImpl:bad.fetchImpl}),error);
  assert.equal(bad.calls.length,1);
 }
});
test('an error object is readable',()=>{
 assert.equal(composioErrorText({error:{message:'User ID is required',code:1811}}),'User ID is required');
 assert.equal(composioErrorText({error:'plain'}),'plain');
});
const claim=()=>({runDate:'2026-12-28',currentDate:'2026-12-28',
 decision:{channel:'instagram_company',decision:'publish',state:'failed',delivery_ref:null,delivery_evidence:{error:'COMPOSIO_INSTAGRAM_GET_USER_INFO_400:[object Object]'}},
 obligation:{external_id:null,evidence:{}},capabilities:[{consumed_at:null}]});
test('the claim of 28 December may continue; any possible post keeps it closed',()=>{
 assert.equal(plan(claim()).eligible,true);
 for(const change of [x=>{x.currentDate='2026-12-29';},x=>{x.capabilities[0].consumed_at='2026-12-28';},x=>{x.capabilities=[];},
  x=>{x.obligation.external_id='179';},x=>{x.decision.delivery_ref='179';},x=>{x.obligation.evidence.possible_provider_side_effect=true;},
  x=>{x.decision.state='published';},x=>{x.decision.delivery_evidence.error='COMPOSIO_INSTAGRAM_POST_IG_USER_MEDIA_400:x';}]){
  const x=claim();change(x);assert.equal(plan(x).eligible,false);
 }
});
test('every Instagram call names the owner and the exact account name stays required',()=>{
 assert.doesNotMatch(publisher,/composioExecuteArgsNoUser/);
 assert.equal([...publisher.matchAll(/composioExecuteArgs\(ctx\.apiKey,ctx\.accountId,ctx\.userId,\s*'INSTAGRAM_/g)].length,5);
 const owned=[...publisher.matchAll(/composioExecuteArgs\((?:ctx\.apiKey,ctx\.accountId,ctx\.userId|apiKey,accountId,userId),\s*'INSTAGRAM_/g)].length;
 assert.equal([...publisher.matchAll(/composioExecuteArgs\([^;]*?'INSTAGRAM_/g)].length,owned,'no Instagram call without its owner');
 assert.match(publisher,/if\(username!==INSTAGRAM_CANONICAL_USERNAME\)throw new Error\('COMPOSIO_INSTAGRAM_CANONICAL_IDENTITY_REQUIRED'\)/);
 assert.ok(publisher.indexOf('publishRightTouched=true;')<publisher.indexOf('await consumePublishCapability(db,capability,runDate,row.channel,textHash,mediaSha);\n        const direct=await publishInstagramViaComposio'));
});
