import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {consumeReviewedWriterHandoff,readDeclaredCandidatePaths} from '../tools/delivery/reviewed-writer-consumer.mjs';
const H='a'.repeat(40),B='b'.repeat(40),M='c'.repeat(40);
const paths=['data/example.json','tests/brain-example.test.mjs'];
function fixture(){
 const manifest={contract:'brain-writer-patch-handoff-v2',prNumber:123,expectedHead:H,expectedBase:B,branch:'fix/original',obligation:'original',candidatePaths:[...paths]};
 const manifestBytes=JSON.stringify(manifest),preflight={headSha:H,prBaseSha:B,executionMainSha:M,branch:manifest.branch,obligation:manifest.obligation,manifestSha256:createHash('sha256').update(manifestBytes).digest('hex'),writeAuthorized:false};
 const pr={number:123,open:true,headSha:H,baseSha:B,branch:manifest.branch,obligation:manifest.obligation,declaredPaths:[...paths]};
 const calls=[],prepared={state:'PREPARED_NOT_PUBLISHED',writeAuthorized:false};
 const input={cwd:'/fixture',manifest,manifestBytes,preflight,holder:'github-actions:12:1',github:{readReviewedPR:async()=>({...pr}),readHead:async branch=>branch==='main'?M:H},slot:{readReservation:async()=>{throw Error('fixture must not grant')},readPendingReservation:async()=>{throw Error('fixture must not grant')}},transport:{inspect:async()=>{},pushExact:async()=>{throw Error('fixture must not push')},readCommit:async()=>{}},authorizedPgQuery:async()=>{throw Error('fixture must not write SQL')},prepareUnion:args=>{calls.push('prepare');assert.deepEqual(args.declaredPaths,paths);return prepared},publishUnion:async args=>{calls.push('delegate');assert.equal(args.prepared,prepared);assert.equal(args.slot,input.slot);throw Error('NATIVE_FENCE_UNPROVEN')}};
 return {input,pr,calls};
}
test('native declaration is unique, complete and ordered as supplied',()=>{
 assert.deepEqual(readDeclaredCandidatePaths('Other: x\nChange-Scope: '+paths.join(', ')+'\n'),paths);
 for(const body of ['', 'Change-Scope: a,', 'Change-Scope: a,a','Change-Scope: a\nChange-Scope: b'])assert.equal(readDeclaredCandidatePaths(body),null);
});
test('missing provider slot fails before local preparation or SQL',async()=>{const f=fixture();delete f.input.slot;await assert.rejects(consumeReviewedWriterHandoff(f.input),/REVIEWED_PROVIDER_SLOT_REQUIRED/);assert.deepEqual(f.calls,[])});
test('real native scope must match the immutable candidate manifest',async()=>{const f=fixture();f.pr.declaredPaths=['data/other.json'];await assert.rejects(consumeReviewedWriterHandoff(f.input),/REVIEWED_NATIVE_SCOPE_UNPROVEN/);assert.deepEqual(f.calls,[])});
test('native head drift fails before local preparation',async()=>{const f=fixture();f.pr.headSha=M;await assert.rejects(consumeReviewedWriterHandoff(f.input),/REVIEWED_CANDIDATE_DRIFT/);assert.deepEqual(f.calls,[])});
test('manifest digest and authority remain fail closed',async()=>{for(const patch of [{manifestSha256:'0'.repeat(64)},{writeAuthorized:true}]){const f=fixture();Object.assign(f.input.preflight,patch);await assert.rejects(consumeReviewedWriterHandoff(f.input),/REVIEWED_CONSUMER_PREFLIGHT_REQUIRED/);assert.deepEqual(f.calls,[])}});
test('exact review prepares once and delegates to the original CAS gate without granting',async()=>{const f=fixture();await assert.rejects(consumeReviewedWriterHandoff(f.input),/NATIVE_FENCE_UNPROVEN/);assert.deepEqual(f.calls,['prepare','delegate'])});
