export const REQUIRED_FINAL_CHECKS = Object.freeze([
  'test','hygiene / admission','preflight','CodeQL python',
  'CodeQL javascript-typescript','Redirect rules - bedrijfsgeheugen',
  'Header rules - bedrijfsgeheugen','netlify_build_parity','website / classify',
  'website / syntax-preflight','website / preview-ready','website / baseline','website / browser'
]);
const paths = diff => new Set((diff?.files || []).flatMap(x => [x.filename,x.previous_filename])
  .filter(x => typeof x === 'string' && x.length > 0));
const latest = (runs,name) => runs.filter(x => x?.name === name && x.head_sha)
  .sort((a,b) => Date.parse(b.completed_at || b.started_at || b.created_at || 0) -
                 Date.parse(a.completed_at || a.started_at || a.created_at || 0))[0];

export function evaluateFinalEpochCatchup(input = {}) {
  const reasons=[];
  const lease=input.lease || {};
  if (input.prNumber !== 6279) reasons.push('FINAL_CATCHUP_PR_NOT_AUTHORIZED');
  if (lease.state !== 'TERMINAL_DELIVERY') reasons.push('LEASE_STATE_NOT_TERMINAL_DELIVERY');
  if (lease.owner !== 'powerhouse-terminal-delivery') reasons.push('LEASE_OWNER_MISMATCH');
  if (!input.headSha || lease.head !== input.headSha) reasons.push('LEASE_HEAD_MISMATCH');
  if (!lease.obligation || lease.obligation !== input.obligationId) reasons.push('LEASE_OBLIGATION_MISMATCH');

  if (lease.driftRefreshes !== 2) reasons.push('NORMAL_DRIFT_BUDGET_NOT_EXHAUSTED_EXACTLY');
  if (lease.finalCatchup === 'USED') reasons.push('FINAL_CATCHUP_ALREADY_USED');
  if (input.activeRunCount !== 0) reasons.push('ACTIVE_REQUIRED_OR_CODEQL_RUNS');
  const main=input.mainDiff || {}, candidate=input.candidateDiff || {};
  const sha40 = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
  const chain=Array.isArray(main.commits)?main.commits:[];
  let parent=input.baseSha;
  const provenEpochs=new Set([parent]);
  let chainValid=sha40(parent)&&sha40(input.currentMainSha)&&
    Number.isInteger(main.ahead_by)&&main.ahead_by>=1&&main.ahead_by<=2&&
    main.total_commits===main.ahead_by&&chain.length===main.ahead_by;
  for(const commit of chain){
    if(!sha40(commit?.sha)||provenEpochs.has(commit.sha)||commit.parents?.[0]?.sha!==parent) chainValid=false;
    parent=commit?.sha;
    provenEpochs.add(parent);
  }
  chainValid=chainValid&&parent===input.currentMainSha;
  if(!chainValid) reasons.push('MAIN_EPOCH_CHAIN_UNPROVEN');
  if(!sha40(lease.mainEpoch)||!chainValid||!provenEpochs.has(lease.mainEpoch)) reasons.push('LEASE_MAIN_EPOCH_MISMATCH');

  if (main.status !== 'ahead' || main.behind_by !== 0 ||
      !Number.isInteger(main.ahead_by) || main.ahead_by < 1 || main.ahead_by > 2 ||
      main.merge_base_commit?.sha !== input.baseSha ||
      !Array.isArray(main.files) || main.files.length === 0)
    reasons.push('MAIN_EPOCH_DELTA_NOT_BOUNDED_ONE_OR_TWO');
  if (candidate.status !== 'ahead' || candidate.behind_by !== 0 ||
      candidate.merge_base_commit?.sha !== input.baseSha ||
      !Array.isArray(candidate.files) || candidate.files.length === 0)
    reasons.push('CANDIDATE_DIFF_NOT_PROVEN');
  const overlap=[...paths(main)].filter(x => paths(candidate).has(x));
  if (overlap.length || (input.pathOverlap || []).length) reasons.push('PATH_OVERLAP');
  if (!Array.isArray(input.contractOverlap) || input.contractOverlap.length) reasons.push('CONTRACT_OVERLAP');
  const runs=Array.isArray(input.checkRuns) ? input.checkRuns : [];
  for (const name of REQUIRED_FINAL_CHECKS) {
    const run=latest(runs,name);
    if (!run || run.head_sha !== input.headSha || run.status !== 'completed' || run.conclusion !== 'success')
      reasons.push('REQUIRED_CHECK_NOT_GREEN:'+name);
  }
  return {allowed:reasons.length===0,reasons,upstreamCommitCount:Number.isInteger(main.ahead_by)?main.ahead_by:null,
    finalCatchupsAllowed:1,normalRefreshLimit:2};
}
