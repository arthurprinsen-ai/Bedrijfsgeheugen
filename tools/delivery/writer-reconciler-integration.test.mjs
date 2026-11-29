import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileReviewedWriter as run} from './writer-reconciler-integration.mjs';
const main='a'.repeat(40),head='b'.repeat(40),base='c'.repeat(40),reviewed='d'.repeat(40);
function fixture(){
 const policy={contract:'brain-writer-approved-paths-v1',paths:['tools/test.mjs']};
 const manifest={contract:'brain-writer-patch-handoff-v2',prNumber:1,obligation:'o',branch:'fix/a',expectedHead:head,expectedBase:base,reviewedMainSha:reviewed,files:[{path:policy.paths[0]}],ownerGrant:{repository:'arthurprinsen-ai/Bedrijfsgeheugen',prNumber:1,owner:'original',obligation:'o',branch:'fix/a',head,revision:'r1',reviewedMainSha:reviewed,contract:'writer-owner-grant-v1',state:'AUTHORIZED',validUntil:2000}};
 const f={policy,manifest,checkoutSha:main,invocationSha:main,clock:()=>1000,readOnlyQuery:async()=>[]};
 f.github={readFile:async p=>JSON.stringify(p.endsWith('paths.json')?f.policy:f.manifest),verifyReviewedAncestor:async()=>true,readReviewedPR:async()=>({open:true,number:1,branch:'fix/a',obligation:'o',headSha:head,baseSha:base}),readHead:async b=>b==='main'?main:head};
 return f;
}
const invoke=f=>run({...f,policyBytes:JSON.stringify(f.policy),manifestBytes:JSON.stringify(f.manifest)});
test('protected integration is advisory even with valid grant',async()=>{const r=await invoke(fixture());assert.equal(r.state,'ORIGINAL_WRITER_REVIEW_REQUIRED');assert.equal(r.mutationAuthority,false);assert.equal(r.dispatched,false);assert.equal(r.brainAck,false)});
test('deny all blocks before lease query',async()=>{const f=fixture();f.policy.paths=[];f.readOnlyQuery=async()=>assert.fail('unexpected SQL');assert.equal((await invoke(f)).state,'OWNER_AUTHORITY_UNPROVEN')});
test('missing grant never authorizes',async()=>{const f=fixture();delete f.manifest.ownerGrant;assert.equal((await invoke(f)).state,'INVALID_IDENTITY')});
test('active lease does not trigger handoff',async()=>{const f=fixture();f.readOnlyQuery=async()=>[{obligation:'o',generation:'1',holder:'other',expires_ms:1500}];assert.equal((await invoke(f)).state,'ACTIVE_LEASE_DEFER')});
test('provider read failure is not lease absence',async()=>{const f=fixture();f.readOnlyQuery=async()=>{throw Error('403')};assert.equal((await invoke(f)).state,'EVIDENCE_UNAVAILABLE')});
