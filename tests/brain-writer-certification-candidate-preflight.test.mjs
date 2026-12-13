import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { prepareCertificationBundle, verifyNoExistingCandidate, replayCertificationState } from '../scripts/brain/preflight-writer-certification-candidate.mjs';
import { evaluateMaterialWritebackClosure } from '../scripts/brain/material-writeback-closure-guard.mjs';

const policy=JSON.parse(fs.readFileSync(new URL('../config/powerhouse-integration-bundle-v1.json',import.meta.url)));
const baseSha='a'.repeat(40);
function fixture(t) {
  const rootDir=fs.mkdtempSync(path.join(os.tmpdir(),'writer-preflight-'));
  t.after(()=>fs.rmSync(rootDir,{recursive:true,force:true}));
  const before=JSON.stringify({writers:[{name:'seo-controle',operationalEvidence:{historical:true}}],mainProtectionReady:false});
  const after=JSON.stringify({writers:[{name:'seo-controle',operationalEvidence:{historical:true,projectionVerification:{verified:true}}}],mainProtectionReady:false});
  return {openPulls:[[]],before,after,expectedAfter:after,policy,baseSha,rootDir,date:'2026-12-12',runId:'48970256657',runAttempt:'1'};
}
test('generates exactly three closure records and metadata for the four-path candidate',t=>{
  const f=fixture(t), result=prepareCertificationBundle(f);
  assert.equal(result.changedPaths.length,4);
  assert.match(result.body,/Scope-Budget: 4/);
  assert.match(result.body,/Obligation-ID: writer-certification-reconcile\|[a-f0-9]{64}/);
  const proof=evaluateMaterialWritebackClosure({changedPaths:result.changedPaths,rootDir:f.rootDir});
  assert.equal(proof.ok,true);
  const record=JSON.parse(fs.readFileSync(path.join(f.rootDir,proof.evidence.brain_learning[0]),'utf8'));
  assert.equal(record.evidence.production_readback_verified,false);
  assert.equal(record.evidence.writer_authority_changed,false);
  assert.deepEqual(record.evidence.changed_writers,['seo-controle']);
});
test('existing candidate on a later page prevents duplicate publication and creates no files',t=>{
  const f=fixture(t);
  assert.throws(()=>prepareCertificationBundle({...f,openPulls:[[],[{number:6416,head:{ref:'brain/writer-certification-reconcile/48970256657-1'}}]]}),/EXISTING_WRITER_CERTIFICATION_CANDIDATE:6416/);
  assert.deepEqual(fs.readdirSync(f.rootDir),[]);
});
test('existing candidate returns a non-authorizing original-owner diagnostic',()=>{
  const headSha='b'.repeat(40), obligationId='writer-certifications|fixture|final-four';
  const pr={number:6416,state:'open',head:{ref:'brain/writer-certification-reconcile/fixture-1',sha:headSha},base:{ref:'main',sha:baseSha},body:'Obligation-ID: '+obligationId+'\nChange-Scope: config/repository-writer-migration.json'};
  assert.throws(()=>verifyNoExistingCandidate([[pr]],obligationId,baseSha),error=>{
    assert.equal(error.message,'EXISTING_WRITER_CERTIFICATION_CANDIDATE:6416');
    assert.equal(error.recoveryHandoff.state,'DEFER_ORIGINAL_OWNER');
    assert.equal(error.recoveryHandoff.reason,'EXACT_CANDIDATE_READBACK_REQUIRED');
    assert.deepEqual(error.recoveryHandoff.pullNumbers,[6416]);
    assert.equal(error.recoveryHandoff.currentMainSha,baseSha);
    assert.equal(error.recoveryHandoff.authorityGranted,false);
    assert.equal(error.recoveryHandoff.mutationExecuted,false);
    assert.equal(error.recoveryHandoff.nativeVerificationRequired,true);
    return true;
  });
});
test('duplicate guard never turns ambiguous or missing observations into an approval',()=>{
  const peer=n=>({number:n,head:{ref:'brain/writer-certification-reconcile/fixture-'+n},body:''});
  for(const [inventory,main] of [[[[peer(2),peer(1)]],baseSha],[[[peer(1)]],undefined]]){
    assert.throws(()=>verifyNoExistingCandidate(inventory,'fixture',main),error=>{
      assert.equal(error.recoveryHandoff.state,'BLOCKED');
      assert.equal(error.recoveryHandoff.authorityGranted,false);
      assert.equal(error.recoveryHandoff.mutationExecuted,false);
      return true;
    });
  }
  assert.doesNotThrow(()=>verifyNoExistingCandidate([[]],'fixture',baseSha));
});
test('competing declared scope also blocks publication',()=>{
  assert.throws(()=>verifyNoExistingCandidate([[{number:42,head:{ref:'other'},body:'Change-Scope: config/repository-writer-migration.json'}]],'another'),/EXISTING_WRITER_CERTIFICATION_CANDIDATE:42/);
});
test('malformed, empty or duplicated page inventories fail closed',()=>{
  for (const inventory of [[],[null],[[{number:1,head:{ref:'x'}}],[{number:1,head:{ref:'x'}}]]]) {
    assert.throws(()=>verifyNoExistingCandidate(inventory,'o'),/INVENTORY_UNVERIFIED/);
  }
});
test('no change or writer identity drift cannot create a candidate',t=>{
  const f=fixture(t);
  assert.throws(()=>prepareCertificationBundle({...f,after:f.before}),/DELTA_REQUIRED/);
  assert.throws(()=>prepareCertificationBundle({...f,after:JSON.stringify({writers:[{name:'unknown'}],mainProtectionReady:false})}),/IDENTITY_DRIFT/);
  assert.throws(()=>prepareCertificationBundle({...f,after:JSON.stringify({...JSON.parse(f.after),authority:'changed'})}),/POLICY_DRIFT/);
  assert.deepEqual(fs.readdirSync(f.rootDir),[]);
});
test('removing any closure artifact or its semantic learning fails validation',t=>{
  const f=fixture(t), result=prepareCertificationBundle(f);
  for(const file of result.changedPaths.filter(p=>!p.startsWith('config/'))) assert.equal(evaluateMaterialWritebackClosure({changedPaths:result.changedPaths.filter(p=>p!==file),rootDir:f.rootDir}).ok,false);
  fs.writeFileSync(path.join(f.rootDir,result.changedPaths.find(p=>p.startsWith('brain/learning/'))),'{}');
  assert.equal(evaluateMaterialWritebackClosure({changedPaths:result.changedPaths,rootDir:f.rootDir}).ok,false);
});
test('an existing evidence filename is never overwritten',t=>{
  const f=fixture(t);prepareCertificationBundle(f);
  assert.throws(()=>prepareCertificationBundle(f),/CLOSURE_PATH_ALREADY_EXISTS/);
});

test('writer policy drift, including approved paths, is rejected before evidence creation',t=>{
  const f=fixture(t);
  for(const [key,value] of [['approvedPaths',['unexpected/**']],['parityVerified',true],['rollbackVerified',true],['structuralContractVerified',true],['unrelated','changed']]){
    const next=JSON.parse(f.after);next.writers[0][key]=value;
    assert.throws(()=>prepareCertificationBundle({...f,after:JSON.stringify(next)}),/WRITER_POLICY_DRIFT:seo-controle/);
  }
  assert.deepEqual(fs.readdirSync(f.rootDir),[]);
});
test('forged derived protection state and forged certification evidence fail closed',t=>{
  const f=fixture(t), next=JSON.parse(f.after);
  next.mainProtectionReady=true;
  assert.throws(()=>prepareCertificationBundle({...f,after:JSON.stringify(next)}),/WRITER_MAIN_PROTECTION_STATE_DRIFT/);
  next.mainProtectionReady=false;
  next.writers[0].operationalCandidateVerified=true;
  assert.throws(()=>prepareCertificationBundle({...f,after:JSON.stringify(next)}),/WRITER_CERTIFICATION_REPLAY_MISMATCH/);
  assert.throws(()=>prepareCertificationBundle({...f,expectedAfter:undefined}),/WRITER_CERTIFICATION_REPLAY_MISMATCH/);
  assert.deepEqual(fs.readdirSync(f.rootDir),[]);
});
test('real original reconciler replay is pinned to committed evidence, not working-tree evidence',t=>{
  const rootDir=fs.mkdtempSync(path.join(os.tmpdir(),'writer-replay-fixture-'));
  t.after(()=>fs.rmSync(rootDir,{recursive:true,force:true}));
  const config='config/repository-writer-migration.json';
  const script='scripts/brain/reconcile-writer-certifications.mjs';
  const evidence='brain/evidence/writer-canary/fixture.json';
  const save=(file,data)=>{const target=path.join(rootDir,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);};
  save(config,JSON.stringify({writers:[{name:'seo-controle',approvedPaths:['docs/'],structuralContractVerified:true,parityVerified:true,rollbackVerified:true,operationalCandidateVerified:false}],mainProtectionReady:false},null,2)+'\n');
  save(script,fs.readFileSync(new URL('../scripts/brain/reconcile-writer-certifications.mjs',import.meta.url)));
  const proof={contract:'BRAIN-DELIVERY-v2',proof:'operational-candidate-shadow-flow',outcome_router:'BG168',current_state_projection:'BG167',writer:'seo-controle',truth_status:'VERIFIED',status:'COMPLETED',projection_verification:{bg168_routed:true,bg167_visible:true,verified:true},verification_pr:1,candidate_pr:2,candidate_branch:'fixture',candidate_base_sha:'a'.repeat(40),candidate_head_sha:'b'.repeat(40),shadow_run_id:'123',shadow_artifact:'fixture',idempotency_key:'fixture'};
  save(evidence,JSON.stringify(proof));
  const git=(...args)=>execFileSync('git',args,{cwd:rootDir,encoding:'utf8'}).trim();
  git('init','-q');git('add','.');git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','fixture');
  const commit=git('rev-parse','HEAD');
  const expected=replayCertificationState({baseSha:commit,rootDir});
  const state=JSON.parse(expected);
  assert.equal(state.mainProtectionReady,true);
  assert.equal(state.writers[0].operationalCandidateVerified,true);
  assert.deepEqual(state.writers[0].approvedPaths,['docs/']);
  save(evidence,JSON.stringify({...proof,status:'REJECTED'}));
  assert.equal(replayCertificationState({baseSha:commit,rootDir}),expected);
});
