#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { planFollowUp } from './regulatory-candidate-closure.mjs';

// Dependabot only changes the version. It cannot write the metadata and closure
// files that admission asks of every candidate, so its pull requests were red by
// design until a session completed them. The existing recovery supervisor runs
// this step and completes the original pull request. Admission, tests and CodeQL
// stay the same and decide on the exact head. Anything that is not provably an
// ordinary npm version update is left alone and named.
const DEPENDABOT = 49699333;
const ACTIONS_BOT = 41898282;
const SHA = /^[0-9a-f]{40}$/;
const VERSION = /^(\d+)\.(\d+)\.(\d+)$/;
const REPLAY = 'tests/brain-dependabot-candidate-closure-20270102.test.mjs';
const MAX_REFRESHES = 5;
const CHECK_START_GRACE_MS = 15 * 60000;
const REQUIRED = ['test', 'hygiene / admission', 'CodeQL javascript-typescript', 'CodeQL python'];
const held = reason => ({ ok: false, reason });
const closureKey = number => new RegExp(`^(?:brain/learning|docs/changes|docs/development-ledger-events)/\\d{4}-\\d{2}-\\d{2}-dependency-pr-${number}\\.(?:json|md)$`);
const closureCount = (number, paths) => paths.filter(path => closureKey(number).test(path)).length;

export function reviewManifest(before, after) {
  const rest = ({ dependencies, devDependencies, ...other }) => JSON.stringify(other);
  if (rest(before) !== rest(after)) return held('MANIFEST_CHANGED_OUTSIDE_VERSIONS');
  const bumps = [];
  for (const group of ['dependencies', 'devDependencies']) {
    const from = before[group] || {}, to = after[group] || {};
    if (JSON.stringify(Object.keys(from)) !== JSON.stringify(Object.keys(to))) return held('DEPENDENCY_ADDED_OR_REMOVED');
    for (const name of Object.keys(from)) {
      if (from[name] === to[name]) continue;
      const a = VERSION.exec(from[name])?.slice(1).map(Number), b = VERSION.exec(to[name])?.slice(1).map(Number);
      if (!a || !b) return held(`VERSION_NOT_EXACT:${name}`);
      if (b[0] !== a[0] || (a[0] === 0 && b[1] !== a[1])) return held(`MAJOR_UPDATE_NEEDS_REVIEW:${name}`);
      if (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2])) return held(`VERSION_LOWERED:${name}`);
      bumps.push({ name, from: from[name], to: to[name] });
    }
  }
  return bumps.length ? { ok: true, bumps } : held('NO_VERSION_CHANGE');
}

// Author names can be typed in a commit. Identity therefore means: the numeric
// account id of the pull request, and a signature that GitHub itself verified.
export function qualify({ pr, commits, files, repo }) {
  if (pr.user?.id !== DEPENDABOT || pr.user?.login !== 'dependabot[bot]') return held('NOT_DEPENDABOT');
  if (pr.state !== 'open' || pr.draft || pr.base?.ref !== 'main' || pr.base.repo?.full_name !== repo || pr.head?.repo?.full_name !== repo) return held('NOT_AN_OPEN_SAME_REPOSITORY_CANDIDATE');
  if ((pr.labels || []).some(label => /do.?not.?merge|hold|blocked|review.required/i.test(label.name || ''))) return held('HELD_BY_LABEL');
  if (/^dependabot\/github_actions\//.test(pr.head.ref)) return held('ACTION_UPDATE_NEEDS_REVIEW');
  if (!/^dependabot\/npm_and_yarn\//.test(pr.head.ref)) return held('ECOSYSTEM_NOT_SUPPORTED');
  if (!commits.length || commits.length >= 100 || commits.at(-1).sha !== pr.head.sha) return held('COMMITS_NOT_COMPLETE');
  if (commits.some(commit => commit.commit?.verification?.verified !== true)) return held('UNVERIFIED_COMMIT');
  if (commits[0].author?.id !== DEPENDABOT || commits[0].committer?.login !== 'web-flow') return held('FIRST_COMMIT_NOT_DEPENDABOT');
  if (commits.slice(1).some(commit => commit.author?.id !== ACTIONS_BOT)) return held('OWNED_BY_ANOTHER_WRITER');
  const paths = files.map(file => file.filename);
  if (files.some(file => file.previous_filename || file.status === 'removed')) return held('FILE_REMOVED_OR_RENAMED');
  if (!paths.includes('package.json') || paths.some(path => path !== 'package.json' && !closureKey(pr.number).test(path))) return held('UNEXPECTED_FILE');
  if (![0, 3].includes(closureCount(pr.number, paths))) return held('CLOSURE_PARTIAL');
  return { ok: true, paths };
}

export function buildClosure({ number, date, bumps, sourceHead }) {
  if (!Number.isSafeInteger(number) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !SHA.test(sourceHead) || !bumps.length) throw Error('DEPENDENCY_CANDIDATE_IDENTITY_INVALID');
  const key = `${date}-dependency-pr-${number}`;
  const rows = bumps.map(bump => `- ${bump.name}: ${bump.from} to ${bump.to}`).join('\n');
  const learning = {
    fingerprint: `dependency|npm|pr-${number}`, date,
    compiler: { failure_class: 'dependency_version_update' },
    root_cause: 'Scheduled Dependabot version update; no defect is claimed.',
    prevention_rule: 'A dependency update reaches main only with its closure set and green required checks on the exact head. Major versions and GitHub Actions need a reviewer.',
    evaluation: { historical_replay: [REPLAY] },
    evidence: { pull_request: number, dependabot_commit: sourceHead, updates: bumps, production_readback: 'PENDING' }
  };
  return {
    [`brain/learning/${key}.json`]: `${JSON.stringify(learning, null, 2)}\n`,
    [`docs/changes/${key}.md`]: `# Dependency update ${date}\n\n${rows}\n\nProposed by Dependabot in pull request ${number}. Release notes are not copied or assessed here.\n`,
    [`docs/development-ledger-events/${key}.md`]: `# Development ledger: dependency update ${date}\n\n- Source: Dependabot, pull request ${number}\n${rows}\n- Status: candidate, not merged\n- Next: required checks on the exact head, then merge\n`
  };
}

// Release notes are text from outside. They are not kept in the body, because a
// line in them could look like delivery metadata.
export function buildBody({ number, baseSha, paths, bumps, refreshes }) {
  if (!SHA.test(baseSha) || closureCount(number, paths) !== 3 || !paths.includes('package.json')) throw Error('DEPENDENCY_CANDIDATE_BODY_INVALID');
  return `${[
    `Obligation-ID: dependency|npm|pr-${number}`, 'Delivery-Lane: dependency', 'Candidate-Type: dependency',
    `Base-SHA: ${baseSha}`, `Change-Scope: ${[...paths].sort().join(', ')}`, `Scope-Budget: ${paths.length}`, 'Supersedes: none',
    `Dependency-Refreshes: ${refreshes}`, '',
    ...bumps.map(bump => `Updates ${bump.name} from ${bump.from} to ${bump.to}.`), '',
    'Dependabot proposed the version. The recovery supervisor added the closure files and this description. Required checks decide.'
  ].join('\n')}\n`;
}

export function planStep({ complete, checks, activeRuns, behindBy, refreshes, headAgeMs }) {
  if (!complete) return 'COMPLETE';
  // The final check only appears when its earlier jobs are done, so a running
  // flight without that check is normal and must not be started again.
  if (activeRuns > 0) return 'WAIT';
  if (REQUIRED.some(name => !checks.some(check => check.name === name)) && headAgeMs > CHECK_START_GRACE_MS) return 'START_CHECKS';
  const step = planFollowUp({ pr: { state: 'open', merged: false }, checks, behindBy, updates: refreshes, maxUpdates: MAX_REFRESHES });
  // Main may have been the cause of a red check. New main means new checks on a
  // new head, never an accepted failure.
  if (step === 'FAILED' && behindBy > 0 && refreshes < MAX_REFRESHES) return 'UPDATE';
  return step;
}

export async function advance({ api, run, repo, number, now = Date.now(), wait = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
  const path = `repos/${repo}`;
  const read = () => api('GET', `${path}/pulls/${number}`);
  const manifest = async ref => JSON.parse(Buffer.from((await api('GET', `${path}/contents/package.json?ref=${ref}`)).content, 'base64').toString('utf8'));
  const inspect = async pr => {
    const commits = await api('GET', `${path}/pulls/${number}/commits?per_page=100`);
    const files = await api('GET', `${path}/pulls/${number}/files?per_page=100`);
    const verdict = qualify({ pr, commits, files, repo });
    if (!verdict.ok) return verdict;
    const compare = await api('GET', `${path}/compare/main...${pr.head.sha}`);
    const baseSha = compare.merge_base_commit.sha;
    const review = reviewManifest(await manifest(baseSha), await manifest(pr.head.sha));
    return review.ok ? { ...verdict, commits, baseSha, behindBy: compare.behind_by, bumps: review.bumps } : review;
  };
  const startChecks = async (pr, body, baseSha) => {
    run('pr', 'merge', String(number), '--repo', repo, '--auto', '--squash');
    run('workflow', 'run', 'required-test.yml', '--repo', repo, '--ref', pr.head.ref, '-f', `pr_number=${number}`, '-f', `base_sha=${baseSha}`, '-f', `head_sha=${pr.head.sha}`, '-f', `candidate_branch=${pr.head.ref}`, '-f', `pr_body=${body}`, '-f', 'pr_labels_json=[]');
    run('workflow', 'run', 'codeql.yml', '--repo', repo, '--ref', pr.head.ref);
  };
  const nextHead = async previous => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const pr = await read();
      if (pr.head.sha !== previous) return pr;
      await wait(3000);
    }
    throw Error('HEAD_CHANGE_NOT_OBSERVED');
  };

  let pr = await read();
  let state = await inspect(pr);
  if (!state.ok) return { number, step: 'HELD', reason: state.reason, changed: false };
  const complete = closureCount(number, state.paths) === 3;
  const refreshes = Number(/^Dependency-Refreshes: (\d+)$/m.exec(pr.body || '')?.[1] || 0);
  const checks = (await api('GET', `${path}/commits/${pr.head.sha}/check-runs?per_page=100`)).check_runs;
  const runs = (await api('GET', `${path}/actions/runs?head_sha=${pr.head.sha}&per_page=100`)).workflow_runs;
  const activeRuns = runs.filter(item => item.status !== 'completed').length;
  const headAgeMs = now - Date.parse(state.commits.at(-1).commit.committer.date);
  const step = planStep({ complete, checks, activeRuns, behindBy: state.behindBy, refreshes, headAgeMs });
  if (!['COMPLETE', 'UPDATE', 'START_CHECKS'].includes(step)) return { number, step, changed: false };

  if (step !== 'START_CHECKS' && state.behindBy > 0) {
    await api('PUT', `${path}/pulls/${number}/update-branch`, { expected_head_sha: pr.head.sha });
    pr = await nextHead(pr.head.sha);
    state = await inspect(pr);
    if (!state.ok) return { number, step: 'HELD', reason: state.reason, changed: true };
  }
  if (!complete) {
    const files = buildClosure({ number, date: new Date(now).toISOString().slice(0, 10), bumps: state.bumps, sourceHead: state.commits[0].sha });
    const head = pr.head.sha;
    const base = await api('GET', `${path}/git/commits/${head}`);
    const tree = await api('POST', `${path}/git/trees`, { base_tree: base.tree.sha, tree: Object.entries(files).map(([file, content]) => ({ path: file, mode: '100644', type: 'blob', content })) });
    const commit = await api('POST', `${path}/git/commits`, { message: `Add closure evidence for dependency update #${number}`, tree: tree.sha, parents: [head] });
    // Not forced: if Dependabot moved its branch in the meantime, this fails and the next run starts again.
    await api('PATCH', `${path}/git/refs/heads/${pr.head.ref}`, { sha: commit.sha, force: false });
    pr = await nextHead(head);
    state = await inspect(pr);
    if (!state.ok) return { number, step: 'HELD', reason: state.reason, changed: true };
  }
  const body = buildBody({ number, baseSha: state.baseSha, paths: state.paths, bumps: state.bumps, refreshes: step === 'UPDATE' ? refreshes + 1 : refreshes });
  await api('PATCH', `${path}/pulls/${number}`, { body });
  await startChecks(pr, body, state.baseSha);
  return { number, step, head: pr.head.sha, changed: true };
}

async function cli() {
  const repo = process.env.GITHUB_REPOSITORY;
  const run = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64e6 });
  const api = async (method, path, body) => {
    const text = execFileSync('gh', ['api', '--method', method, path, ...(body ? ['--input', '-'] : [])], { encoding: 'utf8', maxBuffer: 64e6, ...(body ? { input: JSON.stringify(body) } : {}) });
    return text.trim() ? JSON.parse(text) : null;
  };
  const open = JSON.parse(run('api', '--paginate', '--slurp', `repos/${repo}/pulls?state=open&base=main&per_page=100`)).flat();
  let failed = false;
  for (const { number } of open.filter(pr => pr.user?.id === DEPENDABOT).sort((a, b) => a.number - b.number)) {
    try {
      const result = await advance({ api, run, repo, number });
      console.log(`DEPENDENCY_CANDIDATE:${JSON.stringify(result)}`);
      if (['HELD', 'FAILED', 'UPDATE_LIMIT'].includes(result.step)) console.log(`::warning::DEPENDENCY_CANDIDATE_NEEDS_OWNER:${number}:${result.reason || result.step}`);
      if (result.changed) break; // One candidate per run; the next finished test starts the next run.
    } catch (error) {
      failed = true;
      console.log(`::error::DEPENDENCY_CANDIDATE_FAILED:${number}:${String(error.stderr || error.message).replace(/\s+/g, ' ').slice(0, 400)}`);
    }
  }
  if (failed) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await cli();
