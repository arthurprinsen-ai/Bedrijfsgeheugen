import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectOtherData} from '../netlify/functions/powerhouse-cro-other-data.mjs';
import {classifyOriginalBrainFlightPages,originalBrainFlightSince} from '../tools/delivery/brain-verification-flight-index.mjs';

const terminal=readFileSync('.github/workflows/obligation-terminal-closure.yml','utf8');
const brain=readFileSync('.github/workflows/unified-brain-delivery.yml','utf8');

test('same original terminal dispatches missing exact-head BRAIN read-only verification after merge',()=>{
  assert.match(terminal,/pull_request:\s*\n\s*branches: \[main\]\s*\n\s*types: \[closed\]/);
  assert.match(terminal,/actions: write/);
  assert.match(terminal,/name: Ensure original exact-head read-only BRAIN verification exists/);
  assert.match(terminal,/BRAIN_DISPATCH_PR_NOT_MERGED/);
  assert.match(terminal,/BRAIN_DISPATCH_EXACT_IDENTITY_MISMATCH/);
  assert.match(terminal,/BRAIN_DISPATCH_FOREIGN_REPO/);
  assert.match(terminal,/BRAIN_DISPATCH_MERGE_NOT_ON_PROTECTED_MAIN/);
  assert.match(terminal,/unified-brain-delivery\.yml\/dispatches/);
  assert.match(terminal,/verification_only:"true"/);
  assert.match(terminal,/BRAIN_EXACT_VERIFICATION_ALREADY_REQUESTED/);
  assert.ok(terminal.indexOf('name: Ensure original exact-head read-only BRAIN verification exists')<
    terminal.indexOf('name: Verify exact-head critical delivery gates before terminal claim'));
});

test('still requires real successful BRAIN exact candidate and protected main source',()=>{
  assert.match(terminal,/require_workflow "unified-brain-delivery\.yml" "BRAIN"/);
  assert.match(terminal,/TERMINAL_CRITICAL_GATE_NOT_TERMINAL/);
  assert.match(terminal,/TERMINAL_CRITICAL_GATE_FAILED/);
  assert.match(terminal,/TERMINAL_BRAIN_WORKFLOW_SOURCE_NOT_PROTECTED_MAIN/);
  assert.match(terminal,/brain-verification-flight-index\.mjs --title "\$expected_title" --since "\$since"/);
  assert.match(brain,/MERGED_CANDIDATE_READ_ONLY_VERIFIED/);
  assert.match(brain,/verification_only != true/);
  assert.match(brain,/BG169 GitHub-native production transport/);
  assert.doesNotMatch(terminal,/continue-on-error:\s*true/);
  assert.doesNotMatch(terminal,/recovery_succeeded_without_brain|BRAIN_FAKE_SUCCESS/);
});

test('read-only verification cannot schedule duplicate publisher, skip source or claim commerce',()=>{
  const policy=readFileSync('docs/brain/agent-rules-archive-2026.md','utf8');
  assert.match(policy,/P0_20261101_LINKEDIN_BUYER_FIRST_EDITORIAL_INVARIANT_V1/);
  assert.doesNotMatch(terminal,/schedule:/);
  assert.doesNotMatch(terminal,/Make\.com|Buffer.*publish/);
  assert.doesNotMatch(terminal,/curl .*powerhouse-social-publisher/);
});

test('admin Portal shows original BRAIN incident from source without fabricating terminal outcome',()=>{
  const source=readFileSync('netlify/functions/powerhouse-cro-other-data.mjs','utf8');
  const ui=readFileSync('portal-v2/modules/andere-data.js','utf8');
  assert.match(source,/terminalBrainIncident:datasets\[27\]/);
  assert.match(source,/fingerprint=eq\./);
  assert.match(ui,/data-original-brain-terminal-incident/);
  assert.match(ui,/Oorspronkelijke mislukte controle/);
  assert.match(ui,/href="https:\/\/github\.com\/arthurprinsen-ai\/Bedrijfsgeheugen\/actions\/runs\/41350194932"/);
  const observed=projectOtherData({
    terminalBrainIncident:[{
      fingerprint:'powerhouse|terminal|exact-head-unified-brain-run-missing|20261029-v1',
      maturity:'VALIDATED',occurrence_count:2,
      root_cause:'No original exact-head BRAIN dispatch recorded',
      last_seen_at:'2026-11-01T21:29:40Z'
    }],
    readStates:{terminalBrainIncident:'LIVE'}
  });
  assert.equal(observed.terminalBrainRecovery.status,'RECOVERY_EVIDENCE_DUE');
  assert.equal(observed.terminalBrainRecovery.maturity,'VALIDATED');
  assert.equal(observed.terminalBrainRecovery.occurrenceCount,2);
  assert.equal(observed.terminalBrainRecovery.terminalWorkflowIndependentlyVerified,false);
  assert.equal(observed.terminalBrainRecovery.customerOrdersAttributed,false);
  const unavailable=projectOtherData({readStates:{terminalBrainIncident:'UNAVAILABLE'}});
  assert.equal(unavailable.terminalBrainRecovery.status,'SOURCE_UNVERIFIED');
  assert.equal(unavailable.terminalBrainRecovery.occurrenceCount,null);
});


test('verification-only dispatch never cancels an active original BRAIN run',()=>{
  assert.match(brain,/group: unified-brain-delivery-/);
  assert.match(brain,/cancel-in-progress: \$\{\{ inputs\.verification_only != true \}\}/);
  assert.doesNotMatch(brain,/cancel-in-progress: true/);
  const shouldCancel = verificationOnly => verificationOnly !== true;
  assert.equal(shouldCancel(true), false);
  assert.equal(shouldCancel(false), true);
});

test('terminal reuses even main-indexed BRAIN run for exact PR/head, not PR head_sha-index',()=>{
  const terminalStep=terminal.split('name: Ensure original exact-head read-only BRAIN verification exists')[1]
    ?.split('name: Verify exact-head critical delivery gates before terminal claim')[0];
  assert.ok(terminalStep);
  assert.match(terminalStep,/for guard_check in 1 2; do/);
  assert.match(terminalStep,/BRAIN_FLIGHT_PROVIDER_READ_UNVERIFIED/);
  assert.match(terminalStep,/BRAIN_FLIGHT_HISTORY_BOUNDED_UNPROVEN/);
  assert.match(terminalStep,/gh api --paginate --slurp/);
  assert.match(terminalStep,/runs\?branch=main&event=workflow_dispatch&created=/);
  assert.match(terminalStep,/originalBrainFlightSince/);
  assert.match(terminalStep,/--since "\$since"/);
  assert.match(terminalStep,/PROVIDER_READ_UNVERIFIED/);
  assert.match(terminalStep,/brain-verification-flight-index\.mjs/);
  assert.match(terminalStep,/BRAIN_EXACT_VERIFICATION_ALREADY_REQUESTED/);
  assert.doesNotMatch(terminalStep,/runs\?head_sha=\$\{HEAD_SHA\}/);
  const candidate='b6c2964d85aaaac7f037fd004463ed5d8d5525b5';
  const main='1fe623fa373e04b8f545442c7a80b93cba0ea039';
  const expectedTitle='BRAIN delivery PR #5329 '+candidate;
  const existing=[
    {id:41527548036,head_sha:main,head_branch:'main',event:'workflow_dispatch',
      display_title:expectedTitle,status:'in_progress'},
    {id:41527987774,head_sha:main,head_branch:'main',event:'workflow_dispatch',
      display_title:'BRAIN delivery PR #5330 '+candidate,status:'queued'}
  ];
  const eligible=existing.filter(run=>run.head_branch==='main' &&
    run.event==='workflow_dispatch' && run.display_title===expectedTitle);
  assert.deepEqual(eligible.map(run=>run.id),[41527548036]);
  assert.notEqual(eligible[0].head_sha,candidate,'main run SHA differs from candidate head');
  assert.equal(eligible[0].status,'in_progress');
});


test('full GitHub 343-run pagination finds a main-indexed existing PR flight beyond first 100',()=>{
  const head='467fa3df2f7a8c57e2bdd0d5aadaaabce78ceeca';
  const title='BRAIN delivery PR #5334 '+head;
  const rows=Array.from({length:343},(_,i)=>({
    id:100000+i,event:'workflow_dispatch',head_branch:'main',
    display_title:'BRAIN delivery PR #9999 '+('a'.repeat(40)),
    status:'completed',created_at:'2026-10-01T12:00:00Z'
  }));
  rows[290]={...rows[290],display_title:title,status:'in_progress',
    created_at:'2026-11-03T07:04:13Z'};
  const pages=[rows.slice(0,100),rows.slice(100,200),rows.slice(200,300),rows.slice(300)]
    .map(workflow_runs=>({total_count:343,workflow_runs}));
  assert.equal(classifyOriginalBrainFlightPages([pages[0]],title).status,'PROVIDER_HISTORY_INCOMPLETE');
  const proof=classifyOriginalBrainFlightPages(pages,title);
  assert.equal(proof.status,'EXISTING_FLIGHT');
  assert.equal(proof.run_id,100290);
  assert.equal(proof.active,true);
  assert.equal(proof.safe_to_dispatch,false);
  assert.equal(proof.observed_rows,343);
  const absent=classifyOriginalBrainFlightPages(pages,'BRAIN delivery PR #5336 '+head);
  assert.equal(absent.status,'NO_FLIGHT_PROVEN_FULL_HISTORY');
  assert.equal(absent.safe_to_dispatch,true);
});

test('partial pages, provider identity conflict and invalid source fail closed',()=>{
  const sha='7'.repeat(40),title='BRAIN delivery PR #5336 '+sha;
  const rows=[{id:11,event:'workflow_dispatch',head_branch:'main',
    display_title:title,created_at:'2026-11-03T07:00:00Z'}];
  assert.equal(classifyOriginalBrainFlightPages([{total_count:2,workflow_runs:rows}],title).safe_to_dispatch,false);
  assert.equal(classifyOriginalBrainFlightPages([
    {total_count:2,workflow_runs:rows},{total_count:2,workflow_runs:rows}
  ],title).status,'PROVIDER_HISTORY_INCOMPLETE');
  assert.equal(classifyOriginalBrainFlightPages([
    {total_count:2,workflow_runs:rows},{total_count:3,workflow_runs:[{...rows[0],id:12}]}
  ],title).complete,false);
  assert.equal(classifyOriginalBrainFlightPages([],title).complete,false);
  assert.equal(classifyOriginalBrainFlightPages([{total_count:0,workflow_runs:[]}],'not-an-original-run').complete,false);
  assert.equal(classifyOriginalBrainFlightPages([{total_count:0,workflow_runs:[]}],title).safe_to_dispatch,true);
});

test('provider-created PR lower bound scopes a complete original flight history without risking a pre-PR match',()=>{
  const prCreated='2026-11-12T17:07:05Z';
  assert.equal(originalBrainFlightSince(prCreated),'2026-11-12T16:57:05Z');
  assert.throws(()=>originalBrainFlightSince('not-a-date'),/BRAIN_PROVIDER_PR_CREATED_AT_INVALID/);
  assert.throws(()=>originalBrainFlightSince('2026-13-50T17:07:05Z'),/BRAIN_PROVIDER_PR_CREATED_AT_INVALID/);
  assert.match(terminal,/created=\$\{created_filter\}/);
  assert.match(terminal,/gh api --paginate --slurp "\$query"/);
  assert.match(terminal,/for guard_check in 1 2; do/);
});

test('no false green on GitHub 1000 result cap, old timestamps, truncated or shifting PR-created flight pages',()=>{
  const since='2026-11-12T16:57:05Z';
  const title='BRAIN delivery PR #5673 '+('f'.repeat(40));
  const mk=(id,t,status='completed')=>({id,created_at:t,event:'workflow_dispatch',
    head_branch:'main',display_title:title,status});
  const complete=[{total_count:2,workflow_runs:[mk(1,'2026-11-12T17:01:00Z')]},
    {total_count:2,workflow_runs:[mk(2,'2026-11-12T17:02:00Z','in_progress')]}];
  const result=classifyOriginalBrainFlightPages(complete,title,{since});
  assert.equal(result.status,'EXISTING_FLIGHT');
  assert.equal(result.run_id,2);
  assert.equal(classifyOriginalBrainFlightPages(complete,'BRAIN delivery PR #5679 '+('f'.repeat(40)),{since}).safe_to_dispatch,true);
  assert.equal(classifyOriginalBrainFlightPages([{total_count:1000,workflow_runs:[]}],title,{since}).safe_to_dispatch,false);
  assert.equal(classifyOriginalBrainFlightPages([complete[0]],title,{since}).safe_to_dispatch,false);
  assert.equal(classifyOriginalBrainFlightPages([{total_count:1,workflow_runs:[mk(3,'2026-11-10T10:00:00Z')]}],title,{since}).safe_to_dispatch,false);
  assert.equal(classifyOriginalBrainFlightPages(complete,title,{since:'invalid-date'}).safe_to_dispatch,false);
  assert.equal(classifyOriginalBrainFlightPages([
    {total_count:2,workflow_runs:[mk(1,'2026-11-12T17:01:00Z')]},
    {total_count:3,workflow_runs:[mk(2,'2026-11-12T17:02:00Z')]}
  ],title,{since}).safe_to_dispatch,false);
});

test('final terminal BRAIN gate consumes the same complete original PR-era flight history as the dispatch guard',()=>{
  const critical=terminal.split('name: Verify exact-head critical delivery gates before terminal claim')[1]
    ?.split('name: Require explicit Supabase Edge Function provider readback before terminal claim')[0];
  assert.ok(critical,'terminal critical gate is required');
  const consumer=critical.split('require_workflow() {')[1]?.split('require_required_or_descendant() {')[0];
  assert.ok(consumer,'the original terminal BRAIN verifier must remain the same owner');
  assert.match(consumer,/originalBrainFlightSince/);
  assert.match(consumer,/created=\$\{created_filter\}/);
  assert.match(consumer,/gh api --paginate --slurp "\$query"/);
  assert.match(consumer,/brain-verification-flight-index\.mjs --title "\$expected_title" --since "\$since"/);
  assert.match(consumer,/TERMINAL_BRAIN_HISTORY_INCOMPLETE/);
  assert.match(consumer,/TERMINAL_BRAIN_FLIGHT_ID_UNVERIFIED/);
  assert.match(consumer,/TERMINAL_BRAIN_PROVIDER_HISTORY_UNVERIFIED/);
  assert.match(consumer,/TERMINAL_CRITICAL_GATE_FAILED/);
  assert.match(consumer,/TERMINAL_BRAIN_WORKFLOW_SOURCE_NOT_PROTECTED_MAIN/);
  assert.doesNotMatch(consumer,/runs\?branch=main&event=workflow_dispatch&per_page=100/);
  assert.doesNotMatch(consumer,/TERMINAL_CRITICAL_GATE_PROVEN.*NO_FLIGHT_PROVEN_FULL_HISTORY/);

  const title='BRAIN delivery PR #5816 '+('a'.repeat(40));
  const rows=Array.from({length:205},(_,i)=>({
    id:1000+i,created_at:'2026-11-14T21:25:00Z',
    event:'workflow_dispatch',head_branch:'main',status:'completed',
    display_title:i===180?title:'BRAIN delivery PR #9999 '+('b'.repeat(40))
  }));
  const pages=[
    {total_count:205,workflow_runs:rows.slice(0,100)},
    {total_count:205,workflow_runs:rows.slice(100,200)},
    {total_count:205,workflow_runs:rows.slice(200)}
  ];
  assert.equal(classifyOriginalBrainFlightPages(pages.slice(0,1),title,{since:'2026-11-14T21:00:00Z'}).complete,false);
  assert.equal(classifyOriginalBrainFlightPages(pages,title,{since:'2026-11-14T21:00:00Z'}).run_id,1180);
});
