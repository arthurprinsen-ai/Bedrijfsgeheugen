import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {checkAdmission,createReceiptReader,reconcileReviewedV2,executeReviewedV2} from '../tools/delivery/reviewed-execution.mjs';
import {bindWriterSql} from '../tools/delivery/reviewed-writer-sql.mjs';
import {reserve,loadIntent} from '../tools/delivery/reviewed-statements.mjs';
const {privateKey,publicKey}=generateKeyPairSync('ed25519');
const repository='arthurprinsen-ai/Bedrijfsgeheugen';
const expected={owner:'owner',holder:'github-actions:4:1',head:'a'.repeat(40),main:'b'.repeat(40)};
function signed(data){
 const bytes=JSON.stringify({repository,...data});
 return {bytes,signature:sign(null,Buffer.from(bytes),privateKey).toString('base64')};
}
const admission={...expected,purpose:'reviewed-v2-prewrite',approver:'reviewer',issued:100,expires:200};
const input={...signed(admission),key:publicKey,expected,now:150};
test('exact independent signature only',()=>{
 assert.equal(checkAdmission(input).length,64);
 for(const delta of [{now:200},{now:99},{bytes:input.bytes+' '},{expected:{...expected,head:expected.main}},
 signed({...admission,approver:'owner'}),signed({...admission,repository:'other'})])
 assert.throws(()=>checkAdmission({...input,...delta}));
});
test('provider challenges cannot replay or move between revisions',async()=>{
 let saved;
 const reader=createReceiptReader(publicKey,async ({challenge,kind,expected})=>
   saved??=signed({challenge,kind,...expected,expires:Date.now()+15000}));
 await reader.readReservation(expected);
 await assert.rejects(reader.readReservation(expected),/DRIFT/);
 await assert.rejects(reader.readPendingReservation({...expected,state:'prewrite_pending',revision:2}),/DRIFT/);
});
test('legacy SQL stays closed and no general query is allowed',()=>{
 for(const [sql,args] of [[reserve,Array(8).fill(1)],[loadIntent,[repository]]]){
   assert.throws(()=>bindWriterSql(sql,args));
   assert.deepEqual(bindWriterSql(sql,args,{reviewedConsumer:true}).params,args);
   assert.throws(()=>bindWriterSql(sql+'; select 1',args,{reviewedConsumer:true}));
 }
});
test('empty scope stops before all I/O',async()=>{
 await assert.rejects(executeReviewedV2({manifestBytes:'{}',policy:{paths:[]}}),/POLICY/);
});
test('ambiguous recovery never retries',async()=>{
 for(const rows of [[],[{},{}]]){
 const result=await reconcileReviewedV2({authorizedPgQuery:async sql=>{assert.equal(sql,loadIntent);return rows}});
 assert.equal(result.retryAuthorized,false);
 }
});

import {registration,observerScope,verifyObserver,githubObserverHost} from '../tools/delivery/reviewed-observer.mjs';
test('independent observer requires protected pins and current exact GitHub reads',async()=>{
 const pins={appId:111,installationId:222,slug:'observer',writerAppId:15368,writerUserId:333,reviewerId:444};
 for(const p of [registration,{...pins,appId:5916428},{...pins,appId:15368},{...pins,writerAppId:111},
   {...pins,writerUserId:444}])assert.throws(()=>observerScope(p));
 const e={...expected,...observerScope(pins),prNumber:17,branch:'candidate'};
 const repo={id:1303700955,full_name:repository,owner:{id:236997948}};
 const root='/repos/'+repository,pr=root+'/pulls/17';
 const checks=root+'/commits/'+e.head+'/check-runs?filter=latest&per_page=100';
 const reviews=pr+'/reviews?per_page=100';
 const data={
   '/app':{id:111,slug:'observer',permissions:registration.permissions},
   [root+'/installation']:{id:222,app_id:111,account:repo.owner,repository_selection:'selected',
     suspended_at:null,permissions:registration.permissions},
   '/installation/repositories':{total_count:1,repositories:[repo]},
   [pr]:{number:17,state:'open',draft:false,user:{id:555},head:{repo,ref:e.branch,sha:e.head},base:{repo,ref:'main',sha:e.main}},
   [root+'/git/ref/heads/main']:{object:{sha:e.main}},
   [reviews]:[{state:'APPROVED',commit_id:e.head,user:{type:'User',id:444,login:'other'}}],
   [checks]:{total_count:4,check_runs:['test','hygiene / admission','CodeQL javascript-typescript','CodeQL python']
     .map(name=>({name,app:{id:15368},status:'completed',conclusion:'success',head_sha:e.head}))}
 };
 const run=async(change=()=>{})=>{
   const d=structuredClone(data);
   let count=0;
   const get=async(url,o)=>{
     assert.equal(o.method,'GET');assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store');
     const path=url.slice('https://api.github.com'.length);
     change(d,path,++count);
     return Response.json(d[path]);
   };
   await verifyObserver(e,githubObserverHost(get,(id,...args)=>{assert.equal(id,222);return get(...args)}));
 };
 await run();
 for(const change of [
   d=>d['/app'].id=5916428,d=>d[root+'/installation'].permissions.contents='write',
   d=>d[root+'/installation'].id++,d=>d['/installation/repositories'].total_count++,
   d=>d[reviews][0].commit_id=e.main,d=>d[reviews][0].state='DISMISSED',d=>d[pr].user.id=444,
   d=>d[checks].check_runs[0].app.id=111,d=>d[checks].check_runs[0].status='queued',
   d=>d[checks].check_runs[1].head_sha=e.main,d=>d[checks].check_runs[2].conclusion='failure',
   d=>d[checks].check_runs[3].name='test',d=>d[checks].total_count++,
   (d,path,n)=>{if(n>7)d[pr].head.sha=e.main}
 ])await assert.rejects(run(change),/OBSERVER/);
});

test('externally scoped read-only App assessment cannot substitute for protected approvals',async()=>{
 const {createHash}=await import('node:crypto');
 const keys=[publicKey,generateKeyPairSync('ed25519').publicKey];
 const pair=generateKeyPairSync('ed25519');
 const scope={obligation:'review-1',manifestSha256:'c'.repeat(64)};
 const pins={appId:111,installationId:222,slug:'observer',writerAppId:15368,writerUserId:333,reviewerId:444,
   reviewMode:'app',allowAppReview:true,humanRequired:false,...scope,reviewKey:pair.publicKey,
   reviewKeyDigest:createHash('sha256').update(pair.publicKey.export({type:'spki',format:'der'})).digest('hex')};
 for(const drift of [{humanRequired:true},{humanRequired:undefined},{allowAppReview:false},{reviewKey:publicKey},
   {obligation:'other'},{reviewKeyDigest:''},{manifestSha256:'a'.repeat(64)}])
   assert.throws(()=>observerScope({...pins,...drift},scope,keys));
 const e={...expected,...scope,...observerScope(pins,scope,keys),branch:'candidate',prNumber:17};
 const repo={id:1303700955,full_name:repository,owner:{id:236997948}};
 const run=(change={},state=[],signer=pair.privateKey)=>verifyObserver(e,{
   appGet:async path=>path==='/app'?{id:111,slug:'observer',permissions:registration.permissions}:
     {id:222,app_id:111,account:repo.owner,repository_selection:'selected',suspended_at:null,permissions:registration.permissions},
   installationGet:async(id,path)=>{
     if(path==='/installation/repositories')return {total_count:1,repositories:[repo]};
     if(path.includes('/reviews?'))return state;
     if(path.startsWith('/users/'))return {type:'Bot',login:'observer[bot]',id:444};
     if(path.includes('/git/ref/'))return {object:{sha:e.main}};
     if(path.includes('/check-runs?'))return {total_count:4,check_runs:['test','hygiene / admission','CodeQL javascript-typescript','CodeQL python']
       .map(name=>({name,app:{id:15368},status:'completed',conclusion:'success',head_sha:e.head}))};
     return {number:17,state:'open',draft:false,user:{id:555},head:{repo,ref:e.branch,sha:e.head},base:{repo,ref:'main',sha:e.main}};
   },
   readAssessment:async request=>{
     const bytes=JSON.stringify({...request,issued:Date.now(),expires:Date.now()+5000,decision:'APPROVED',...change});
     return {bytes,signature:sign(null,Buffer.from(bytes),signer).toString('base64')};
   }
 },pins.reviewKey);
 await run();
 for(const drift of [{challenge:'old'},{head:'other'},{expires:1},{decision:'REJECTED'},{reviewerId:333},{manifestSha256:'wrong'}])
   await assert.rejects(run(drift));
 await assert.rejects(run({},[{state:'CHANGES_REQUESTED'}]));
 await assert.rejects(run({},[],privateKey));
});

import {verifyEnvelope} from '../tools/delivery/reviewed-supervisor.mjs';
test('independent host must sign exact challenge, method, installation, SHA and purpose within one minute',()=>{
 const scope={purpose:'reviewed-v2-github-read',repository,main:expected.main,head:expected.head,
   method:'GET',path:'/app',challenge:'offline-challenge',installationId:195345752};
 const receipt=signed({...scope,issued:100,expires:200,status:200});
 assert.equal(verifyEnvelope(receipt,publicKey,scope,150).status,200);
 for(const changed of [{method:'POST'},{challenge:'old'},{path:'/different'},{head:expected.main},
   {purpose:'reviewed-v2-policy'},{installationId:1}])
   assert.throws(()=>verifyEnvelope(receipt,publicKey,{...scope,...changed},150));
 for(const now of [99,200])assert.throws(()=>verifyEnvelope(receipt,publicKey,scope,now));
 assert.throws(()=>verifyEnvelope({...receipt,bytes:receipt.bytes+' '},publicKey,scope,150));
});
