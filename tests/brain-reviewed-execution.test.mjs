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
