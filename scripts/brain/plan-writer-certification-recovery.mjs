// Source-only proposal for the EXISTING certification producer, not a writer.
// This module cannot authorize, acquire a lease, dispatch, or mutate GitHub.
const CONFIG = 'config/repository-writer-migration.json';
const PREFIX = 'brain/writer-certification-reconcile/';
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const positive = value => Number.isSafeInteger(value) && value > 0;
const lineValues = (body, name) => typeof body === 'string'
  ? body.split(/\r?\n/).filter(line => line.startsWith(`${name}:`)).map(line => line.slice(name.length+1).trim()) : [];
const scope = body => {
  const lines = lineValues(body, 'Change-Scope');
  return lines.length === 1 ? lines[0].split(',').map(p => p.trim()).filter(Boolean) : [];
};
const unique = values => new Set(values).size === values.length;
const samePaths = (a,b) => Array.isArray(a) && Array.isArray(b) && unique(a) && unique(b) &&
  a.length===b.length && a.every(p=>b.includes(p));
function result(state, reason, extra={}) {
  return Object.freeze({state,reason,...extra,authorityGranted:false,mutationExecuted:false,nativeVerificationRequired:true});
}

// Inputs are observations, NOT authority. Caller must independently establish
// complete inventory, immutable refs, original owner, exact replay and lease.
// No new permissions or new scheduler; existing normal creation preflight stays.
export function planCertificationRecovery({openPulls,inventoryComplete,currentMainSha,proposedObligation,observation}={}) {
  if(inventoryComplete!==true || !sha(currentMainSha) || typeof proposedObligation!=='string' || !proposedObligation ||
    !Array.isArray(openPulls) || !openPulls.length || openPulls.some(page=>!Array.isArray(page)))
    return result('BLOCKED','INVENTORY_OR_MAIN_UNVERIFIED');
  const pulls=openPulls.flat();
  if(pulls.some(p=>!positive(p?.number)||typeof p?.head?.ref!=='string'||typeof p?.body!=='string') || !unique(pulls.map(p=>p.number)))
    return result('BLOCKED','INVENTORY_OR_MAIN_UNVERIFIED');
  const matches=pulls.filter(p=>p.head.ref.startsWith(PREFIX)||lineValues(p.body,'Obligation-ID').includes(proposedObligation)||scope(p.body).includes(CONFIG)||
    lineValues(p.body,'Change-Scope').some(value=>value.split(',').map(x=>x.trim()).includes(CONFIG)));
  if(matches.length===0) return result('NEW_CANDIDATE_PREFLIGHT','NO_MATCHING_OPEN_CANDIDATE');
  if(matches.length!==1) return result('BLOCKED','COMPETING_OPEN_CANDIDATES',{pullNumbers:matches.map(p=>p.number)});
  const p=matches[0], o=observation;
  const obligation=lineValues(p.body,'Obligation-ID'), declared=scope(p.body);
  if(!p.head.ref.startsWith(PREFIX)||p.state!=='open'||p.base?.ref!=='main'||!sha(p.head.sha)||
    !sha(p.base.sha)||obligation.length!==1||!obligation[0]||declared.length!==1||declared[0]!==CONFIG)
    return result('BLOCKED','CANDIDATE_IDENTITY_OR_SCOPE_UNVERIFIED',{pullNumber:p.number});
  const identity={pullNumber:p.number,branch:p.head.ref,headSha:p.head.sha,baseSha:p.base.sha,mainSha:currentMainSha,obligationId:obligation[0]};
  if(!o||o.pullNumber!==p.number||o.branch!==p.head.ref||o.headSha!==p.head.sha||o.baseSha!==p.base.sha||
    o.mainSha!==currentMainSha||o.obligationId!==obligation[0]||!samePaths(o.changedPaths,[CONFIG]))
    return result('DEFER_ORIGINAL_OWNER','EXACT_CANDIDATE_READBACK_REQUIRED',identity);
  if(o.originalOwnerVerified!==true||o.sameRepositoryVerified!==true||o.completeTreeVerified!==true||
    !digest(o.protectedReplaySha256)||o.protectedReplaySha256!==o.candidateConfigSha256)
    return result('DEFER_ORIGINAL_OWNER','ORIGINAL_OWNER_OR_REPLAY_UNPROVEN',identity);
  if(o.nativeWorkInProgress!==false) return result('DEFER_ORIGINAL_OWNER','REUSE_OR_VERIFY_NATIVE_RUN',identity);
  if(p.base.sha!==currentMainSha) return result('DEFER_ORIGINAL_OWNER','ORIGINAL_OWNER_RECONCILE_MAIN_EPOCH',identity);
  if(o.requiredFailure!=='INTEGRATION_BUNDLE_CLOSURE_INCOMPLETE'||
    !samePaths(o.missingClosureKinds,['activity_ledger','brain_learning','human_documentation']))
    return result('DEFER_ORIGINAL_OWNER','EXACT_CLOSURE_FAILURE_UNPROVEN',identity);
  // Still not a grant. A reviewed exact path list, independent protected approval,
  // native exclusive writer lease/CAS, and current main must be verified by the
  // existing protected consumer. Do not call mutation code from this module.
  return result('REVIEWED_SAME_OWNER_REPAIR_PROPOSAL','COMPLETE_CLOSURE_ON_EXISTING_LINEAGE',{
    ...identity, missingClosureKinds:['activity_ledger','brain_learning','human_documentation'],
    requiredNext:'EXISTING_OWNER_PROTECTED_REVIEW_AND_NATIVE_PREFLIGHT',
    forbidNewCandidate:true
  });
}
