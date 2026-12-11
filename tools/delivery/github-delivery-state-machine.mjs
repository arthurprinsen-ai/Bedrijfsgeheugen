import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDeliveryMetadata, parseWriterLease, validateDeliveryMetadata } from './delivery-hygiene.mjs';

const SHA40=/^[0-9a-f]{40}$/i;
const normalize=v=>String(v??'').trim();
const field=(body,label)=>[...String(body??'').matchAll(new RegExp(`^${label}:\\s*(.+)$`,'gim'))].map(m=>normalize(m[1]));
const uniq=a=>[...new Set(a)];

export function createCandidateIdentity({obligationId,headSha,mainEpochSha}={}){
  const obligation=normalize(obligationId);
  const head=normalize(headSha).toLowerCase();
  const epoch=normalize(mainEpochSha).toLowerCase();
  if(!obligation) throw new Error('OBLIGATION_ID_MISSING');
  if(!SHA40.test(head)) throw new Error('CANDIDATE_HEAD_INVALID');
  if(!SHA40.test(epoch)) throw new Error('MAIN_EPOCH_INVALID');
  return Object.freeze({obligation_id:obligation,candidate_head_sha:head,main_epoch_sha:epoch,key:`${obligation}:${head}:${epoch}`});
}

export function validateMachineReadablePrBody({body='',candidateHeadSha='',currentMainSha='',policy={},enforceCurrentMainEpoch=false}={}){
  const metadata=parseDeliveryMetadata(body);
  const errors=[...validateDeliveryMetadata(metadata,policy).errors];
  for(const label of ['Obligation-ID','Delivery-Lane','Candidate-Type','Base-SHA']){
    const values=field(body,label);
    if(values.length!==1) errors.push(values.length===0?`${label.toUpperCase().replaceAll('-','_')}_MISSING`:`${label.toUpperCase().replaceAll('-','_')}_DUPLICATE`);
  }
  const supersedes=field(body,'Supersedes');
  if(supersedes.length>1) errors.push('SUPERSEDES_DUPLICATE');
  const lease=parseWriterLease(body);
  const terminal=lease.state==='TERMINAL_DELIVERY';
  if(terminal){
    const required=['Writer-Lease-State','Writer-Lease-Owner','Writer-Lease-Scope','Writer-Lease-Head','Writer-Lease-Main-Epoch','Writer-Lease-Obligation'];
    for(const label of required){
      const values=field(body,label);
      if(values.length!==1) errors.push(values.length===0?`${label.toUpperCase().replaceAll('-','_')}_MISSING`:`${label.toUpperCase().replaceAll('-','_')}_DUPLICATE`);
    }
    const leaseEpoch=normalize(field(body,'Writer-Lease-Main-Epoch')[0]).toLowerCase();
    const leaseObligation=normalize(field(body,'Writer-Lease-Obligation')[0]);
    if(!SHA40.test(leaseEpoch)) errors.push('WRITER_LEASE_MAIN_EPOCH_INVALID');
    if(leaseObligation!==metadata.obligationId) errors.push('WRITER_LEASE_OBLIGATION_DRIFT');
    if(candidateHeadSha && normalize(lease.headSha).toLowerCase()!==normalize(candidateHeadSha).toLowerCase()) errors.push('WRITER_LEASE_HEAD_DRIFT');
    if(enforceCurrentMainEpoch && currentMainSha && leaseEpoch!==normalize(currentMainSha).toLowerCase()) errors.push('WRITER_LEASE_MAIN_EPOCH_DRIFT');
  }
  return Object.freeze({ok:errors.length===0,errors:uniq(errors),metadata,lease,terminal});
}


export function evaluateTerminalBranchWriteGuard({
  body='',observedHeadSha='',expectedHeadSha='',capturedMainEpochSha='',currentMainSha='',obligationId='',mutationKind='content',
  mainSyncOverlap,mainSyncContractOverlap,expectedOwner=''
}={}){
  const observed=normalize(observedHeadSha).toLowerCase();
  const expected=normalize(expectedHeadSha).toLowerCase();
  const captured=normalize(capturedMainEpochSha).toLowerCase();
  const current=normalize(currentMainSha).toLowerCase();
  const actualObligation=normalize(obligationId);
  const kind=normalize(mutationKind).toLowerCase()||'content';
  const reasons=[];
  if(!SHA40.test(observed)) reasons.push('OBSERVED_HEAD_INVALID');
  if(!SHA40.test(expected)) reasons.push('EXPECTED_HEAD_INVALID');
  if(!SHA40.test(captured)) reasons.push('CAPTURED_MAIN_EPOCH_INVALID');
  if(!SHA40.test(current)) reasons.push('CURRENT_MAIN_INVALID');
  if(SHA40.test(observed)&&SHA40.test(expected)&&observed!==expected) reasons.push('EXPECTED_HEAD_CAS_MISMATCH');
  if(SHA40.test(captured)&&SHA40.test(current)&&captured!==current) reasons.push('CAPTURED_MAIN_EPOCH_STALE');

  const lease=parseWriterLease(body);
  if(lease.state==='TERMINAL_DELIVERY'){
    if(SHA40.test(observed)&&lease.headSha!==observed) reasons.push('TERMINAL_LEASE_HEAD_DRIFT');
    if(SHA40.test(current)&&lease.mainEpochSha!==current) reasons.push('TERMINAL_LEASE_MAIN_EPOCH_DRIFT');
    if(actualObligation&&lease.obligationId&&lease.obligationId!==actualObligation) reasons.push('TERMINAL_LEASE_OBLIGATION_DRIFT');
    if(!['metadata','readback','main-sync'].includes(kind)) reasons.push('TERMINAL_CANDIDATE_IMMUTABLE');
  }

  const pathOverlap=Array.isArray(mainSyncOverlap)?mainSyncOverlap.filter(Boolean):[];
  const contractOverlap=Array.isArray(mainSyncContractOverlap)?mainSyncContractOverlap.filter(Boolean):[];
  const mainSyncRequested=kind==='main-sync';
  if(mainSyncRequested&&(pathOverlap.length||contractOverlap.length)) reasons.push('MAIN_SYNC_OVERLAP_REQUIRES_RECONCILIATION');

  if(lease.state==='MAIN_SYNC' && !['metadata','readback','main-sync'].includes(kind)) reasons.push('MAIN_SYNC_CONTENT_WRITE_FORBIDDEN');
  if(mainSyncRequested){
    if(!Array.isArray(mainSyncOverlap)||!Array.isArray(mainSyncContractOverlap)) reasons.push('MAIN_SYNC_OVERLAP_EVIDENCE_REQUIRED');
    if(lease.state!=='MAIN_SYNC') reasons.push('MAIN_SYNC_PREWRITE_LEASE_REQUIRED');
    if(lease.state==='MAIN_SYNC'){
      if(!lease.owner||!normalize(expectedOwner)||lease.owner!==normalize(expectedOwner)) reasons.push('MAIN_SYNC_OWNER_MISMATCH');
      if(!lease.scope||!actualObligation||lease.obligationId!==actualObligation||parseDeliveryMetadata(body).obligationId!==actualObligation) reasons.push('MAIN_SYNC_OBLIGATION_MISMATCH');
      if(lease.headSha!==observed||lease.headSha!==expected) reasons.push('MAIN_SYNC_HEAD_MISMATCH');
      if(lease.mainEpochSha!==current||captured!==current) reasons.push('MAIN_SYNC_TARGET_MISMATCH');
      for(const label of ['Obligation-ID','Writer-Lease-State','Writer-Lease-Owner','Writer-Lease-Scope','Writer-Lease-Head','Writer-Lease-Main-Epoch','Writer-Lease-Obligation']){
        if(field(body,label).length!==1) reasons.push('MAIN_SYNC_AMBIGUOUS_METADATA:'+label);
      }
    }
  }
  const uniqueReasons=uniq(reasons);
  const epochReasons=new Set(['CAPTURED_MAIN_EPOCH_STALE','TERMINAL_LEASE_MAIN_EPOCH_DRIFT']);
  const mainSyncSafe=mainSyncRequested
    && lease.state==='MAIN_SYNC'
    && uniqueReasons.length===0;
  if(mainSyncSafe){
    return Object.freeze({
      ok:true,
      state:'SAME_LINEAGE_MAIN_SYNC_ADMITTED',
      action:'ALLOW_COMPARE_AND_SWAP_MAIN_SYNC',
      canMutateCandidate:true,
      requiresExpectedHead:true,
      requiresCurrentMainEpoch:true,
      observedHead:observed||null,
      expectedHead:expected||null,
      capturedMainEpoch:captured||null,
      currentMain:current||null,
      mutationKind:kind,
      lease,
      reasons:uniqueReasons,
      mainSyncOverlap:pathOverlap,
      mainSyncContractOverlap:contractOverlap
    });
  }

  const reconciliationRequired=mainSyncRequested&&uniqueReasons.includes('MAIN_SYNC_OVERLAP_REQUIRES_RECONCILIATION');
  const acquireSyncLease=mainSyncRequested&&lease.state==='TERMINAL_DELIVERY'
    && uniqueReasons.includes('MAIN_SYNC_PREWRITE_LEASE_REQUIRED')
    && uniqueReasons.every(reason=>reason==='MAIN_SYNC_PREWRITE_LEASE_REQUIRED'||epochReasons.has(reason));
  const epochOnly=uniqueReasons.length>0&&uniqueReasons.every(reason=>epochReasons.has(reason));
  const successorRequired=uniqueReasons.includes('TERMINAL_CANDIDATE_IMMUTABLE');
  const ok=uniqueReasons.length===0;
  const state=ok?'WRITE_ADMITTED'
    :reconciliationRequired?'SAME_LINEAGE_RECONCILIATION_REQUIRED'
    :acquireSyncLease?'MAIN_SYNC_LEASE_ACQUISITION_REQUIRED'
    :epochOnly?'SAME_LINEAGE_SYNC_REQUIRED'
    :successorRequired?'SUCCESSOR_REQUIRED'
    :'WRITE_BLOCKED';
  const action=ok?'ALLOW_COMPARE_AND_SWAP_WRITE'
    :reconciliationRequired?'RECONCILE_EXISTING_CANDIDATE_OR_PROVE_UNSYNCHRONIZABLE'
    :acquireSyncLease?'ACQUIRE_AND_READBACK_MAIN_SYNC_LEASE'
    :epochOnly?'REVALIDATE_AND_SYNC_EXISTING_CANDIDATE'
    :successorRequired?'CREATE_SUCCESSOR_FROM_CURRENT_MAIN'
    :'BLOCK_STALE_WRITE';
  return Object.freeze({
    ok,state,action,
    canMutateCandidate:ok,
    requiresExpectedHead:true,
    requiresCurrentMainEpoch:true,
    observedHead:observed||null,
    expectedHead:expected||null,
    capturedMainEpoch:captured||null,
    currentMain:current||null,
    mutationKind:kind,
    lease,
    reasons:uniqueReasons,
    mainSyncOverlap:pathOverlap,
    mainSyncContractOverlap:contractOverlap
  });
}

export function scanStaticSecurity(diff=''){
  const text=String(diff??'');
  const findings=[];
  const rules=[
    ['PRIVATE_KEY',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
    ['GITHUB_TOKEN_LITERAL',/(?:ghp_|github_pat_)[A-Za-z0-9_]{20,}/],
    ['AWS_ACCESS_KEY_LITERAL',/AKIA[0-9A-Z]{16}/],
    ['SUPABASE_JWT_LITERAL',/eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/]
  ];
  for(const [id,re] of rules) if(re.test(text)) findings.push(id);
  return Object.freeze({ok:findings.length===0,findings});
}

export function evaluateBranchHygiene({headRef='',baseRef='main'}={}){
  const head=normalize(headRef);
  const base=normalize(baseRef);
  const reasons=[];
  if(base!=='main') reasons.push('BASE_NOT_MAIN');
  if(!head) reasons.push('HEAD_REF_MISSING');
  if(head==='main') reasons.push('DIRECT_MAIN_FORBIDDEN');
  if(/\s/.test(head)) reasons.push('HEAD_REF_WHITESPACE');
  return Object.freeze({ok:reasons.length===0,reasons});
}

export function evaluateTestWorkflowCoverage({changedPaths=[],classifiedLanes=[]}={}){
  const tests=changedPaths.filter(p=>/^tests\/.+\.test\.mjs$/.test(p));
  const reasons=[];
  if(tests.length && !classifiedLanes.length) reasons.push('TESTS_WITHOUT_CLASSIFIED_LANE');
  return Object.freeze({ok:reasons.length===0,reasons,tests,classifiedLanes:uniq(classifiedLanes)});
}

function conclusionOk(v){return ['success','neutral','skipped'].includes(normalize(v).toLowerCase());}
// BG169 admission race (#6394, run 48014485052): a fresh exact-head
// `hygiene / admission` run was in_progress when BG169 read required checks.
// Pending/missing is NOT failure and NOT green: it is a durable wait state.
const PENDING_CHECK_STATES=new Set(['queued','in_progress','pending','waiting','requested','expected','missing','']);
export function isPendingCheckConclusion(v){return PENDING_CHECK_STATES.has(normalize(v).toLowerCase());}
export const BG169_ADMISSION_RESUME_CONTRACT='BG169-ADMISSION-RESUME-v1';
export const BG169_ADMISSION_EXIT_PENDING=75;

export function evaluateTerminalMergeGuard({
  body='',policy={},candidateNumber=0,candidateHeadSha='',validatedHeadSha='',currentMainSha='',behindBy=null,mergeable=null,
  requiredChecks=[],openCandidates=[]
}={}){
  const contract=validateMachineReadablePrBody({body,candidateHeadSha,currentMainSha,policy,enforceCurrentMainEpoch:true});
  const reasons=[...contract.errors];
  if(!contract.terminal) reasons.push('TERMINAL_WRITER_LEASE_REQUIRED');
  if(normalize(candidateHeadSha).toLowerCase()!==normalize(validatedHeadSha).toLowerCase()) reasons.push('VALIDATED_HEAD_DRIFT');
  if(!SHA40.test(normalize(candidateHeadSha))) reasons.push('CANDIDATE_HEAD_INVALID');
  if(!SHA40.test(normalize(validatedHeadSha))) reasons.push('VALIDATED_HEAD_INVALID');
  if(!SHA40.test(normalize(currentMainSha))) reasons.push('CURRENT_MAIN_INVALID');
  if(!Number.isSafeInteger(behindBy)||behindBy<0) reasons.push('MAIN_ANCESTRY_UNVERIFIED');
  else if(behindBy!==0) reasons.push('BEHIND_MAIN');
  if(mergeable!==true) reasons.push(mergeable===false?'MERGE_CONFLICT':'MERGEABILITY_UNRESOLVED');
  if(!requiredChecks.length) reasons.push('REQUIRED_CHECK_SET_EMPTY');
  const checkName=c=>c.name||c.context||'unknown';
  const pendingChecks=requiredChecks.filter(c=>!conclusionOk(c.conclusion)&&isPendingCheckConclusion(c.conclusion)).map(checkName);
  const failed=requiredChecks.filter(c=>!conclusionOk(c.conclusion)&&!isPendingCheckConclusion(c.conclusion)).map(checkName);
  if(failed.length) reasons.push(`REQUIRED_CHECKS_NOT_GREEN:${failed.join(',')}`);
  if(pendingChecks.length) reasons.push(`REQUIRED_CHECKS_PENDING:${pendingChecks.join(',')}`);
  const newer=openCandidates.filter(c=>{
    const m=parseDeliveryMetadata(c.body||'');
    return Number(c.number)!==Number(candidateNumber)
      && Number(c.number)>Number(candidateNumber)
      && m.obligationId
      && m.obligationId===contract.metadata.obligationId;
  });
  if(newer.length) reasons.push(`CANONICAL_SUCCESSOR_EXISTS:${newer.map(c=>c.number).join(',')}`);
  const identity=contract.metadata.obligationId && SHA40.test(normalize(candidateHeadSha)) && SHA40.test(normalize(currentMainSha))
    ? createCandidateIdentity({obligationId:contract.metadata.obligationId,headSha:candidateHeadSha,mainEpochSha:currentMainSha})
    : null;
  // Only transient provider facts may wait: pending/missing required checks and
  // GitHub's unresolved mergeability. Every other reason stays a hard block.
  const waitable=reasons.length>0&&reasons.every(r=>r.startsWith('REQUIRED_CHECKS_PENDING:')||r==='MERGEABILITY_UNRESOLVED');
  const state=!reasons.length?'TERMINAL_MERGE_ADMITTED':waitable?'TERMINAL_MERGE_ADMISSION_PENDING':'BLOCKED_TERMINAL_MERGE';
  const action=!reasons.length?'ALLOW_EXACT_HEAD_PROTECTED_MERGE':waitable?'WAIT_DURABLY_AND_RESUME_EXACT_HEAD':'BLOCK_TERMINAL_MERGE';
  return Object.freeze({ok:reasons.length===0,pending:waitable,state,action,reasons,identity,contract,failedChecks:failed,pendingChecks});
}

// Durable checkpoint for a BG169 flight whose admission is still pending after
// the bounded in-run wait. It grants nothing: the EXISTING Repository Janitor
// backlog-promotion-continuation re-dispatches the same BG169 for the same
// obligation + exact head + main epoch, which re-runs every gate from scratch.
export function createBg169AdmissionCheckpoint({guard,prNumber=0,attempts=0,runId='',observedAt=new Date().toISOString()}={}){
  if(!guard||guard.pending!==true) throw new Error('BG169_CHECKPOINT_REQUIRES_PENDING_GUARD');
  const identity=guard.identity;
  if(!identity) throw new Error('BG169_CHECKPOINT_IDENTITY_MISSING');
  return Object.freeze({
    contract:BG169_ADMISSION_RESUME_CONTRACT,
    checkpoint:'POWERHOUSE-ASYNC-CHECKPOINT-v1',
    observed_at:observedAt,
    obligation_id:identity.obligation_id,
    candidate_head_sha:identity.candidate_head_sha,
    main_epoch_sha:identity.main_epoch_sha,
    idempotency_key:identity.key,
    pr_number:Number(prNumber)||0,
    workflow_run_id:String(runId||''),
    wait_attempts:Number(attempts)||0,
    state:'BG169_ADMISSION_PENDING_DURABLE_WAIT',
    open_gates:[...guard.pendingChecks,...(guard.reasons.includes('MERGEABILITY_UNRESOLVED')?['mergeability']:[])],
    side_effects_proven:{writer_lease_metadata:true,merge:false,production:false},
    terminal_verified:false,
    green:false,
    recovery_owner:'powerhouse-repository-janitor/backlog-promotion-continuation',
    next_safe_action:'REDISPATCH_SAME_BG169_EXACT_HEAD_AFTER_REQUIRED_AND_CODEQL_COMPLETE',
    resume_condition:'same obligation_id + candidate_head_sha + main_epoch_sha; all required checks completed success on exact head; otherwise successor/sync per existing lease rules'
  });
}

function arg(name){const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:'';}
const isCli=process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(isCli){
  const cmd=process.argv[2];
  try{
    if(cmd==='security-static'){
      const diff=fs.readFileSync(arg('--diff'),'utf8');
      const result=scanStaticSecurity(diff);
      console.log(JSON.stringify(result,null,2));
      if(!result.ok) process.exitCode=78;
    } else if(cmd==='terminal-guard'){
      const payload=JSON.parse(fs.readFileSync(arg('--input'),'utf8'));
      const result=evaluateTerminalMergeGuard(payload);
      console.log(JSON.stringify(result,null,2));
      if(!result.ok) process.exitCode=result.pending?BG169_ADMISSION_EXIT_PENDING:78;
    } else if(cmd==='admission-checkpoint'){
      const payload=JSON.parse(fs.readFileSync(arg('--input'),'utf8'));
      const guard=evaluateTerminalMergeGuard(payload);
      const checkpoint=createBg169AdmissionCheckpoint({guard,prNumber:payload.candidateNumber,attempts:arg('--attempts'),runId:arg('--run-id')});
      fs.writeFileSync(arg('--output'),JSON.stringify(checkpoint,null,2)+'\n');
      console.log(JSON.stringify(checkpoint,null,2));
    } else if(cmd==='terminal-write-guard'){
      const payload=JSON.parse(fs.readFileSync(arg('--input'),'utf8'));
      const result=evaluateTerminalBranchWriteGuard(payload);
      console.log(JSON.stringify(result,null,2));
      if(!result.ok) process.exitCode=78;
    } else {
      throw new Error('USAGE: github-delivery-state-machine.mjs security-static --diff <file> | terminal-guard --input <file> | admission-checkpoint --input <file> --output <file> [--attempts n --run-id id] | terminal-write-guard --input <file>');
    }
  }catch(error){console.error(`GITHUB_DELIVERY_STATE_MACHINE_FAILED: ${error.message}`);process.exitCode=1;}
}
