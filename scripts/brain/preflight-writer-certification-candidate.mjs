import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { compileClosurePlan, compilePrContract } from '../../tools/delivery/integration-bundle-compiler.mjs';
import { evaluateMaterialWritebackClosure } from './material-writeback-closure-guard.mjs';
import { planCertificationRecovery } from './plan-writer-certification-recovery.mjs';

const configPath='config/repository-writer-migration.json';
const prefix='brain/writer-certification-reconcile/';
const testPath='tests/brain-writer-certification-candidate-preflight.test.mjs';
const sha256=value=>createHash('sha256').update(value).digest('hex');

export function verifyNoExistingCandidate(openPulls, obligationId, currentMainSha) {
  if (!Array.isArray(openPulls) || !openPulls.length || openPulls.some(page=>!Array.isArray(page))) {
    throw new Error('WRITER_CANDIDATE_INVENTORY_UNVERIFIED');
  }
  const pulls=openPulls.flat();
  if (pulls.some(p=>!Number.isSafeInteger(p?.number)||p.number<1||typeof p?.head?.ref!=='string')||
      new Set(pulls.map(p=>p.number)).size!==pulls.length) throw new Error('WRITER_CANDIDATE_INVENTORY_UNVERIFIED');
  const existing=pulls.filter(p=>p.head.ref.startsWith(prefix)||
    (typeof p.body==='string'?p.body:'').split(/\r?\n/).some(line=>
      line.trim()===('Obligation-ID: '+obligationId)||
      (line.startsWith('Change-Scope:')&&line.slice(13).split(',').some(v=>v.trim()===configPath))));
  if (existing.length) {
    // Preserve the original duplicate-publication denial. The diagnostic is
    // never an authorization, a dispatch, a lease, or a branch mutation.
    const error=new Error('EXISTING_WRITER_CERTIFICATION_CANDIDATE:'+existing.map(p=>p.number).join(','));
    let state='BLOCKED', reason='RECOVERY_OBSERVATION_UNAVAILABLE';
    try {
      const plan=planCertificationRecovery({openPulls,inventoryComplete:true,currentMainSha,proposedObligation:obligationId});
      // The inventory is not native writer evidence. Even an unexpected plan
      // result cannot relax this original rejection.
      if (['BLOCKED','DEFER_ORIGINAL_OWNER'].includes(plan.state)) {
        state=plan.state;
        reason=plan.reason;
      }
    } catch { /* diagnostic only: preserve the original denial */ }
    const handoff={state,reason,pullNumbers:existing.map(p=>p.number).sort((a,b)=>a-b),
      currentMainSha:typeof currentMainSha==='string'&&/^[a-f0-9]{40}$/.test(currentMainSha)?currentMainSha:null,
      authorityGranted:false,mutationExecuted:false,nativeVerificationRequired:true,
      requiredNext:'ORIGINAL_OWNER_EXACT_CANDIDATE_READBACK_AND_PROTECTED_REVIEW'};
    error.recoveryHandoff=Object.freeze(handoff);
    // No raw PR body, branch, credential, or provider-supplied free text.
    try { process.stderr.write('WRITER_CERTIFICATION_RECOVERY_HANDOFF:'+JSON.stringify(handoff)+'\n'); }
    catch { /* logging failure cannot authorize a duplicate */ }
    throw error;
  }
}

// Replay only the original reconciler and canary files from the exact trusted
// checkout, in an isolated directory. The working tree's evidence is not used.
export function replayCertificationState({baseSha,rootDir}) {
  if (!/^[a-f0-9]{40}$/.test(baseSha)) throw new Error('WRITER_CANDIDATE_IDENTITY_REQUIRED');
  const git=(...args)=>execFileSync('git',args,{cwd:rootDir,maxBuffer:16*1024*1024});
  const scriptPath='scripts/brain/reconcile-writer-certifications.mjs';
  const evidenceDir='brain/evidence/writer-canary';
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'writer-certification-replay-'));
  try {
    const copy=(file)=>{
      const dst=path.join(tmp,file);
      fs.mkdirSync(path.dirname(dst),{recursive:true});
      fs.writeFileSync(dst,git('show',baseSha+':'+file),{flag:'wx'});
    };
    copy(configPath);
    copy(scriptPath);
    fs.mkdirSync(path.join(tmp,evidenceDir),{recursive:true});
    const entries=git('ls-tree','-z',baseSha+':'+evidenceDir).toString('utf8').split('\0').filter(Boolean);
    for(const entry of entries){
      const tab=entry.indexOf('\t');
      if(tab<0) throw new Error('WRITER_REPLAY_EVIDENCE_INVALID');
      const name=entry.slice(tab+1);
      if(!name.endsWith('.json')) continue;
      if(!/^100(?:644|755) blob [a-f0-9]{40}$/.test(entry.slice(0,tab))||name.includes('/')||name==='.'||name==='..') {
        throw new Error('WRITER_REPLAY_EVIDENCE_INVALID');
      }
      copy(evidenceDir+'/'+name);
    }
    execFileSync(process.execPath,[path.join(tmp,scriptPath),'--write'],{cwd:tmp,maxBuffer:16*1024*1024});
    return fs.readFileSync(path.join(tmp,configPath),'utf8');
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}

export function prepareCertificationBundle({before,after,expectedAfter,baseSha,openPulls,policy,date,runId,runAttempt,rootDir}) {
  if (!/^[a-f0-9]{40}$/.test(baseSha)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||
      !/^\d+$/.test(String(runId))||!/^\d+$/.test(String(runAttempt))) throw new Error('WRITER_CANDIDATE_IDENTITY_REQUIRED');
  const previous=JSON.parse(before), next=JSON.parse(after);
  // Certification reconciliation must not modify unrelated top-level policy.
  const topLevel=({writers,mainProtectionReady,...other})=>other;
  if(!isDeepStrictEqual(topLevel(previous),topLevel(next))) throw new Error('WRITER_POLICY_DRIFT');
  if (!Array.isArray(previous.writers)||!Array.isArray(next.writers)||
      [...previous.writers,...next.writers].some(w=>!w||typeof w.name!=='string'||!w.name)) throw new Error('WRITER_STATE_INVALID');
  const digest=sha256(after);
  if (sha256(before)===digest) throw new Error('WRITER_CERTIFICATION_DELTA_REQUIRED');
  const prior=new Map(previous.writers.map(writer=>[writer.name,writer]));
  if (prior.size!==previous.writers.length||next.writers.length!==prior.size||
      new Set(next.writers.map(w=>w.name)).size!==prior.size||
      next.writers.some(w=>!prior.has(w.name))) throw new Error('WRITER_IDENTITY_DRIFT');
  // Only the three fields actually written by the original reconciler may vary.
  // This includes protection against approvedPaths, parity and rollback drift.
  const nonCertification=({candidateMode,operationalCandidateVerified,operationalEvidence,...writerPolicy})=>writerPolicy;
  for(const writer of next.writers) {
    if(!isDeepStrictEqual(nonCertification(prior.get(writer.name)),nonCertification(writer))) {
      throw new Error('WRITER_POLICY_DRIFT:'+writer.name);
    }
  }
  const derivedReady=next.writers.every(w=>w.structuralContractVerified===true&&
    w.operationalCandidateVerified===true&&w.parityVerified===true&&w.rollbackVerified===true);
  if(next.mainProtectionReady!==derivedReady) throw new Error('WRITER_MAIN_PROTECTION_STATE_DRIFT');
  if(typeof expectedAfter!=='string'||after!==expectedAfter) throw new Error('WRITER_CERTIFICATION_REPLAY_MISMATCH');
  const changed=next.writers.filter(w=>!isDeepStrictEqual(prior.get(w.name),w)).map(w=>w.name).sort();
  if (!changed.length) throw new Error('WRITER_CERTIFICATION_DELTA_REQUIRED');
  const obligationId='writer-certification-reconcile|'+digest;
  verifyNoExistingCandidate(openPulls,obligationId,baseSha);
  const stem=date+'-writer-certification-reconcile-'+digest.slice(0,16);
  const learning='brain/learning/'+stem+'.json';
  const doc='docs/changes/'+stem+'.md';
  const ledger='docs/development-ledger-events/'+stem+'.md';
  const changedPaths=[configPath,learning,doc,ledger].sort();
  const closure=compileClosurePlan({changedPaths,policy,obligationId});
  if (!closure.ready) throw new Error('INTEGRATION_BUNDLE_CLOSURE_INCOMPLETE:'+closure.missing.join(','));
  const historicalFailure='https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48984924277/job/150666079333';
  const evidence={state:'CANDIDATE_NOT_RELEASED',base_sha:baseSha,previous_config_sha256:sha256(before),candidate_config_sha256:digest,
    changed_writers:changed,exact_replay_verified:true,source_run:'https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/'+runId,
    run_attempt:Number(runAttempt),historical_failure:historicalFailure,production_readback_verified:false,writer_authority_changed:false};
  const record={date,fingerprint:'writer-certification-reconcile|integration-closure|'+digest,maturity:'OBSERVED',
    compiler:{failure_class:'CI',scope:'DELIVERY',machine_enforceable:true,security_sensitive:true},
    root_cause:'Historical PR #6416 was generated without the required activity ledger, Brain learning and human documentation.',
    prevention:'Generate and validate the complete integration bundle on the original producer before publishing a candidate. Retain the single existing owner, independent approval, writer lease, Required, CodeQL, protected merge and terminal readback.',
    evaluation:{historical_replay:[testPath],shadow:[testPath],canary:[testPath]},evidence};
  const details='Obligation: '+obligationId+'\n\nBase: '+baseSha+'\n\nCandidate configuration SHA-256: '+digest+
    '\n\nChanged writer records: '+changed.join(', ')+'\n\nSource: '+evidence.source_run+'\n\nHistorical failure: '+historicalFailure+
    '\n\nCandidate-only reconciliation of existing historical evidence. No new operational certification, authority grant, approval or live result is asserted. Protected checks, original terminal owner and independent readback remain mandatory.\n';
  const outputs=[[learning,JSON.stringify(record,null,2)+'\n'],[doc,'# Writer certification reconciliation\n\n'+details],[ledger,'# Writer certification candidate event\n\n'+details]];
  for(const [file] of outputs) if(fs.existsSync(path.join(rootDir,file))) throw new Error('WRITER_CLOSURE_PATH_ALREADY_EXISTS:'+file);
  for(const [file,body] of outputs) {
    const target=path.join(rootDir,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,body,{flag:'wx'});
  }
  const material=evaluateMaterialWritebackClosure({changedPaths,rootDir});
  if (!material.ok) throw new Error('MATERIAL_WRITEBACK_CLOSURE_BLOCKED:'+material.missing.join(','));
  const contract=compilePrContract({metadata:{obligationId,deliveryLane:'automation',candidateType:'recovery',baseSha,supersedes:'none'},changedPaths});
  return {obligationId,baseSha,changedPaths,body:contract.text+'\n\n'+details};
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [inventoryPath,outputPath]=process.argv.slice(2);
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
  const baseSha=git('rev-parse','HEAD');
  const remote=git('ls-remote','--exit-code','origin','refs/heads/main').split(/\s+/)[0];
  if(baseSha!==remote) throw new Error('WRITER_CANDIDATE_BASE_DRIFT');
  const before=execFileSync('git',['show','HEAD:'+configPath],{encoding:'utf8'});
  const after=fs.readFileSync(configPath,'utf8');
  const expectedAfter=replayCertificationState({baseSha,rootDir:process.cwd()});
  const plan=prepareCertificationBundle({before,after,expectedAfter,baseSha,openPulls:JSON.parse(fs.readFileSync(inventoryPath,'utf8')),
    policy:JSON.parse(fs.readFileSync('config/powerhouse-integration-bundle-v1.json','utf8')),
    date:new Date().toISOString().slice(0,10),runId:process.env.GITHUB_RUN_ID,runAttempt:process.env.GITHUB_RUN_ATTEMPT,rootDir:process.cwd()});
  execFileSync('git',['add','--',...plan.changedPaths]);
  const staged=execFileSync('git',['diff','--cached','--name-only','-z'],{encoding:'utf8'}).split('\0').filter(Boolean).sort();
  if(JSON.stringify(staged)!==JSON.stringify(plan.changedPaths)) throw new Error('WRITER_CANDIDATE_STAGE_SCOPE_DRIFT');
  fs.writeFileSync(outputPath,JSON.stringify(plan)+'\n',{flag:'wx'});
}
