import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createExactRecoveryCommit } from '../tools/delivery/writer-exact-oid-transport.mjs';
const old='a'.repeat(40), next='b'.repeat(40), content='safe';
const sha=createHash('sha256').update(content).digest('hex');
function fixture(opts={}){
 let calls=0, headReads=0, body;
 const commit=createExactRecoveryCommit({token:'fixture',fetchImpl:async(url,request)=>{calls++;body=JSON.parse(request.body);assert.equal(url,'https://api.github.com/graphql');return {ok:true,json:async()=>opts.result??{data:{createCommitOnBranch:{commit:{oid:next}}}}};}});
 const input={branch:'fix/recovery',expectedHead:old,writes:[{path:'src/example.js',content,contentSha256:sha}],verifyAuthority:async()=>true,readHead:async()=>++headReads===1?old:next,readFile:async()=>content,...opts.input};
 return {run:()=>commit(input),calls:()=>calls,body:()=>body};
}
test('exact head OID and independent readback',async()=>{const f=fixture();assert.deepEqual(await f.run(),{applied:true,newHead:next,mergeAuthorized:false,productionVerified:false});assert.equal(f.body().variables.input.expectedHeadOid,old);assert.equal(f.body().variables.input.branch.repositoryNameWithOwner,'arthurprinsen-ai/Bedrijfsgeheugen');});
test('denied authority never writes',async()=>{const f=fixture({input:{verifyAuthority:async()=>false}});await assert.rejects(f.run(),/AUTHORITY_DENIED/);assert.equal(f.calls(),0);});
test('stale head never writes',async()=>{const f=fixture({input:{readHead:async()=>next}});await assert.rejects(f.run(),/HEAD_DRIFT/);assert.equal(f.calls(),0);});
test('invalid hash never writes',async()=>{const f=fixture({input:{writes:[{path:'src/example.js',content:'changed',contentSha256:sha}]}});await assert.rejects(f.run(),/PATCH_DIGEST_MISMATCH/);assert.equal(f.calls(),0);});
test('main never writes',async()=>{const f=fixture({input:{branch:'main'}});await assert.rejects(f.run(),/INVALID_RECOVERY_BRANCH/);assert.equal(f.calls(),0);});
test('protected configuration never writes',async()=>{const f=fixture({input:{writes:[{path:'config/brain-writer-approved-paths.json',content,contentSha256:sha}]}});await assert.rejects(f.run(),/INVALID_RECOVERY_PATH/);assert.equal(f.calls(),0);});
test('provider CAS error is unconfirmed',async()=>{const f=fixture({result:{errors:[{message:'head mismatch'}]}});await assert.rejects(f.run(),/GITHUB_EXACT_CAS_UNCONFIRMED/);});
test('content readback mismatch fails closed',async()=>{const f=fixture({input:{readFile:async()=> 'wrong'}});await assert.rejects(f.run(),/GITHUB_CONTENT_READBACK_MISMATCH/);});
