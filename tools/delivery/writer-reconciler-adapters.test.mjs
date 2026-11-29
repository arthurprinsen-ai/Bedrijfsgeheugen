import test from 'node:test';
import assert from 'node:assert/strict';
import {planOriginalWriterRecovery as run,LEASE_READ_SQL} from './writer-reconciler-adapters.mjs';
const c={repository:'arthurprinsen-ai/Bedrijfsgeheugen',prNumber:6212,owner:'owner',obligation:'ob',branch:'fix/a',head:'a'.repeat(40),main:'b'.repeat(40),revision:'r1'};
const fixture=()=>({candidate:c,clock:()=>1000,github:{readReviewedPR:async()=>({number:6212,branch:c.branch,headSha:c.head,obligation:c.obligation,open:true}),readHead:async b=>b==='main'?c.main:c.head},readApprovedOwnerGrant:async()=>({...c,state:'AUTHORIZED',receipt:'r',validUntil:2000}),readOnlyQuery:async(sql,params)=>{assert.equal(sql,LEASE_READ_SQL);assert.deepEqual(params,['ob']);return []}});
async function check(opts,state){const r=await run(opts);assert.equal(r.state,state);assert.equal(r.mutationAuthority,false);assert.equal(r.leaseAcquired,false);assert.equal(r.brainAck,false);return r;}
test('independent native and grant readers produce advisory handoff',()=>check(fixture(),'ORIGINAL_OWNER_HANDOFF_REQUIRED'));
test('branch ref disagreement blocks',()=>{const f=fixture();f.github.readHead=async()=>c.main;return check(f,'EVIDENCE_UNAVAILABLE')});
test('wrong native obligation blocks',()=>{const f=fixture();f.github.readReviewedPR=async()=>({number:6212,branch:c.branch,headSha:c.head,obligation:'other',open:true});return check(f,'NATIVE_IDENTITY_DRIFT')});
test('query errors do not imply absent lease',()=>check({...fixture(),readOnlyQuery:async()=>{throw Error('403')}},'EVIDENCE_UNAVAILABLE'));
test('active lease defers',()=>check({...fixture(),readOnlyQuery:async()=>[{obligation:'ob',generation:'4',holder:'other',expires_ms:'1500'}]},'ACTIVE_LEASE_DEFER'));
test('released lease retains generation',async()=>{const r=await check({...fixture(),readOnlyQuery:async()=>[{obligation:'ob',generation:'4',holder:null,branch:null,branch_sha:null,main_sha:null,expires_ms:null}]},'ORIGINAL_OWNER_HANDOFF_REQUIRED');assert.equal(r.handoff.observedGeneration,4)});
test('malformed expiry is not expired',()=>check({...fixture(),readOnlyQuery:async()=>[{obligation:'ob',generation:'4',holder:'other',expires_ms:null}]},'EVIDENCE_UNAVAILABLE'));
test('absent trusted grant reader blocks',()=>check({...fixture(),readApprovedOwnerGrant:null},'ADAPTER_REQUIRED'));
