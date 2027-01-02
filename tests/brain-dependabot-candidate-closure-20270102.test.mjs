import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, buildBody, buildClosure, planStep, qualify, reviewManifest } from '../tools/delivery/dependabot-candidate-closure.mjs';
import { validateMachineReadablePrBody } from '../tools/delivery/github-delivery-state-machine.mjs';
import { compileClosurePlan } from '../tools/delivery/integration-bundle-compiler.mjs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const policy = json('config/powerhouse-delivery-hygiene-v1.json');
const bundle = json('config/powerhouse-integration-bundle-v1.json');
const sha = c => c.repeat(40);
const repo = 'owner/site';
const bot = { id: 49699333, login: 'dependabot[bot]' };
const signed = { verification: { verified: true }, committer: { date: '2027-01-01T00:00:00Z' } };
const bump = { sha: sha('b'), author: bot, committer: { login: 'web-flow' }, commit: signed };
const own = c => ({ sha: sha(c), author: { id: 41898282 }, committer: { login: 'web-flow' }, commit: signed });
const original = (over = {}) => ({
  number: 7, state: 'open', draft: false, user: bot, body: 'Bumps a package.',
  base: { ref: 'main', repo: { full_name: repo } },
  head: { ref: 'dependabot/npm_and_yarn/production-1', sha: sha('b'), repo: { full_name: repo } }, ...over
});
const only = [{ filename: 'package.json', status: 'modified' }];
const manifest = version => ({ private: true, dependencies: { '@netlify/blobs': version, parse5: '8.1.1' } });
const reason = over => qualify({ pr: original(), commits: [bump], files: only, repo, ...over }).reason;
const names = ['test', 'hygiene / admission', 'CodeQL javascript-typescript', 'CodeQL python'];
const checks = conclusion => names.map((name, id) => ({ id, name, status: 'completed', conclusion }));

test('the raw Dependabot body still fails admission', () => {
  const result = validateMachineReadablePrBody({ body: original().body, candidateHeadSha: sha('b'), policy });
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes('OBLIGATION_ID_MISSING'));
  assert.equal(compileClosurePlan({ changedPaths: ['package.json'], policy: bundle }).ready, false);
});

test('only a proven, untouched Dependabot npm update qualifies', () => {
  assert.equal(qualify({ pr: original(), commits: [bump], files: only, repo }).ok, true);
  assert.equal(reason({ pr: original({ user: { id: 1, login: 'dependabot[bot]' } }) }), 'NOT_DEPENDABOT');
  assert.equal(reason({ pr: original({ head: { ...original().head, repo: { full_name: 'fork/site' } } }) }), 'NOT_AN_OPEN_SAME_REPOSITORY_CANDIDATE');
  assert.equal(reason({ pr: original({ head: { ...original().head, ref: 'dependabot/github_actions/x-1' } }) }), 'ACTION_UPDATE_NEEDS_REVIEW');
  assert.equal(reason({ commits: [{ ...bump, commit: { ...signed, verification: { verified: false } } }] }), 'UNVERIFIED_COMMIT');
  assert.equal(reason({ pr: original({ head: { ...original().head, sha: sha('c') } }), commits: [bump, { ...own('c'), author: { id: 5 } }] }), 'OWNED_BY_ANOTHER_WRITER');
  assert.equal(reason({ files: [...only, { filename: 'netlify.toml', status: 'modified' }] }), 'UNEXPECTED_FILE');
  assert.equal(reason({ files: [...only, { filename: 'docs/changes/2027-01-02-dependency-pr-8.md', status: 'added' }] }), 'UNEXPECTED_FILE');
  assert.equal(reason({ pr: original({ labels: [{ name: 'do-not-merge' }] }) }), 'HELD_BY_LABEL');
});

test('only exact, upward, non-major versions of existing packages are accepted', () => {
  const before = manifest('11.1.12');
  assert.deepEqual(reviewManifest(before, manifest('11.1.15')).bumps, [{ name: '@netlify/blobs', from: '11.1.12', to: '11.1.15' }]);
  assert.match(reviewManifest(before, manifest('12.0.0')).reason, /^MAJOR_UPDATE/);
  assert.match(reviewManifest(before, manifest('^11.1.15')).reason, /^VERSION_NOT_EXACT/);
  assert.match(reviewManifest(before, manifest('11.1.11')).reason, /^VERSION_LOWERED/);
  assert.equal(reviewManifest(before, { ...manifest('11.1.15'), scripts: { postinstall: 'x' } }).reason, 'MANIFEST_CHANGED_OUTSIDE_VERSIONS');
  assert.equal(reviewManifest(before, { ...before, dependencies: { ...before.dependencies, extra: '1.0.0' } }).reason, 'DEPENDENCY_ADDED_OR_REMOVED');
});

test('the completed candidate meets the unchanged metadata and closure contracts', () => {
  const bumps = [{ name: '@netlify/blobs', from: '11.1.12', to: '11.1.15' }];
  const files = buildClosure({ number: 7, date: '2027-01-02', bumps, sourceHead: sha('b') });
  const paths = ['package.json', ...Object.keys(files)];
  const body = buildBody({ number: 7, baseSha: sha('a'), paths, bumps, refreshes: 0 });
  assert.deepEqual(validateMachineReadablePrBody({ body, candidateHeadSha: sha('d'), policy }).errors, []);
  assert.equal(compileClosurePlan({ changedPaths: paths, policy: bundle }).ready, true);
  assert.match(body, /^Scope-Budget: 4$/m);
  const learning = JSON.parse(files['brain/learning/2027-01-02-dependency-pr-7.json']);
  assert.ok(learning.compiler.failure_class && learning.evaluation.historical_replay.length);
});

test('a red or running candidate is never merged or started twice', () => {
  const base = { complete: true, activeRuns: 0, behindBy: 0, refreshes: 0, headAgeMs: 3600000 };
  assert.equal(planStep({ ...base, checks: checks('failure') }), 'FAILED');
  assert.equal(planStep({ ...base, checks: checks('success') }), 'WAIT');
  assert.equal(planStep({ ...base, checks: [], activeRuns: 1 }), 'WAIT');
  assert.equal(planStep({ ...base, checks: [] }), 'START_CHECKS');
  assert.equal(planStep({ ...base, checks: checks('failure'), behindBy: 3 }), 'UPDATE');
  assert.equal(planStep({ ...base, checks: checks('failure'), behindBy: 3, refreshes: 5 }), 'FAILED');
  assert.equal(planStep({ ...base, checks: checks('success'), behindBy: 3, refreshes: 5 }), 'UPDATE_LIMIT');
});

function fakeGitHub({ behind = 3, after = '11.1.15', foreign = false } = {}) {
  const state = { pr: original(), commits: [bump], files: [...only], behind, writes: [], started: [] };
  if (foreign) { state.commits.push({ ...own('f'), author: { id: 5 } }); state.pr.head.sha = sha('f'); }
  const push = commit => { state.commits.push(commit); state.pr = { ...state.pr, head: { ...state.pr.head, sha: commit.sha } }; };
  let pending;
  const api = async (method, path, body) => {
    if (method !== 'GET') state.writes.push(`${method} ${path.replace(`repos/${repo}/`, '')}`);
    if (path.endsWith('/update-branch')) { assert.equal(body.expected_head_sha, state.pr.head.sha); state.behind = 0; return push(own('c')); }
    if (path.endsWith('/git/trees')) { pending = body.tree.map(item => ({ filename: item.path, status: 'added' })); return { sha: sha('e') }; }
    if (method === 'POST' && path.endsWith('/git/commits')) { assert.deepEqual(body.parents, [state.pr.head.sha]); return { sha: sha('d') }; }
    if (path.includes('/git/refs/heads/')) { assert.equal(body.force, false); state.files.push(...pending); return push(own('d')); }
    if (path.includes('/git/commits/')) return { tree: { sha: sha('9') } };
    if (method === 'PATCH') { state.pr = { ...state.pr, body: body.body }; return state.pr; }
    if (path.includes('/commits?')) return state.commits;
    if (path.includes('/files?')) return state.files;
    if (path.includes('/compare/')) return { merge_base_commit: { sha: sha('a') }, behind_by: state.behind };
    if (path.includes('/contents/')) return { content: Buffer.from(JSON.stringify(manifest(path.endsWith(sha('a')) ? '11.1.12' : after))).toString('base64') };
    if (path.includes('/check-runs')) return { check_runs: checks('failure') };
    if (path.includes('/actions/runs')) return { workflow_runs: [] };
    return state.pr;
  };
  return { state, go: () => advance({ api, run: (...args) => state.started.push(args.slice(0, 3).join(' ')), repo, number: 7, now: Date.parse('2027-01-02T12:00:00Z'), wait: async () => {} }) };
}

test('one run takes the original pull request to current main, completes it and starts the same checks', async () => {
  const github = fakeGitHub();
  const result = await github.go();
  assert.deepEqual([result.step, result.head], ['COMPLETE', sha('d')]);
  assert.equal(github.state.files.length, 4);
  assert.deepEqual(validateMachineReadablePrBody({ body: github.state.pr.body, candidateHeadSha: sha('d'), policy }).errors, []);
  assert.deepEqual(github.state.started, ['pr merge 7', 'workflow run required-test.yml', 'workflow run codeql.yml']);
});

test('a major update or another writer is left untouched', async () => {
  for (const options of [{ after: '12.0.0' }, { foreign: true }]) {
    const github = fakeGitHub(options);
    assert.equal((await github.go()).step, 'HELD');
    assert.deepEqual([github.state.writes, github.state.started], [[], []]);
  }
});

test('the existing supervisor runs the step and the weekblog writer starts its checks', () => {
  const supervisor = readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml', 'utf8');
  assert.match(supervisor, /run: node tools\/delivery\/dependabot-candidate-closure\.mjs/);
  const weekblog = readFileSync('.github/workflows/weekblog.yml', 'utf8');
  const opened = weekblog.indexOf('pr_url=$(gh pr create');
  assert.ok(opened > 0 && weekblog.indexOf('gh workflow run required-test.yml', opened) > opened && weekblog.indexOf('gh workflow run codeql.yml', opened) > opened);
  assert.doesNotMatch(weekblog, /gh pr merge/);
});
