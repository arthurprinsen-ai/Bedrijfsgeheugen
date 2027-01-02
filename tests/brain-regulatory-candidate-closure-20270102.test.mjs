import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { buildCandidateBody, buildCandidateFiles, planSuperseded } from '../tools/delivery/regulatory-candidate-closure.mjs';
import { evaluatePrAdmissionPreflight } from '../tools/delivery/pr-admission-preflight.mjs';

const sha = c => c.repeat(40);
const state = { checkedAt: '2027-01-02T10:14:19Z', sources: {
  a: { id: 'a', url: 'https://a.example', checkedAt: '2027-01-02T10:14:19Z', contentSha256: 'x', previousSha256: 'y', changed: true },
  b: { id: 'b', url: 'https://b.example', checkedAt: '2026-12-05T11:49:49Z', contentSha256: 'z', changed: false } } };
const files = buildCandidateFiles({ runId: '200', date: '2027-01-02', state });
const paths = ['data/regulatory-source-state.json', ...Object.keys(files)];

test('a candidate carries the closure set and a body the admission parsers accept', () => {
  assert.equal(paths.length, 4);
  const learning = JSON.parse(files[paths.find(p => p.startsWith('brain/learning/'))]);
  assert.ok(learning.compiler.failure_class);
  assert.deepEqual(learning.evidence.sources.map(s => s.id), ['a'], 'only sources observed in this run');
  const body = buildCandidateBody({ runId: '200', baseSha: sha('a'), headSha: sha('b'), paths });
  const policy = JSON.parse(readFileSync('config/powerhouse-delivery-hygiene-v1.json', 'utf8'));
  const result = evaluatePrAdmissionPreflight({ body, changedPaths: paths, policy, mergeBaseSha: sha('a') });
  assert.deepEqual(result.errors, []);
});

test('only older observations of the same writer are released', () => {
  const pr = (number, run, extra = {}) => ({ number, state: 'open', user: { login: 'github-actions[bot]' }, base: { ref: 'main' },
    head: { ref: `writer/regulatory-source-watch/${run}`, sha: sha('c'), repo: { full_name: 'o/r' } },
    body: `Obligation-ID: regulatory-source-watch-${run}\nRegulatory-Candidate-Type: source-observation\nWriter-Lease-State: TERMINAL_DELIVERY\nWriter-Lease-Owner: regulatory-source-watch-${run}\nWriter-Lease-Scope: data/regulatory-source-state.json\nWriter-Lease-Release: X`, ...extra });
  const plan = planSuperseded([pr(1, 100), pr(2, 200), pr(3, 300), pr(4, 90, { user: { login: 'someone' } }),
    pr(5, 80, { body: 'Writer-Lease-Owner: other' }), pr(6, 70, { head: { ref: 'writer/x/70', sha: sha('c'), repo: { full_name: 'o/r' } } })],
  { number: 2, runId: '200', repo: 'o/r' });
  assert.deepEqual(plan.map(p => p.number), [1]);
  assert.match(plan[0].body, /^Writer-Lease-State: RELEASED_SUPERSEDED$/m);
  assert.doesNotMatch(plan[0].body, /TERMINAL_DELIVERY/);
});

test('the workflow starts both required checks on the exact candidate head', () => {
  const w = readFileSync('.github/workflows/regulatory-source-watch.yml', 'utf8');
  assert.match(w, /actions: write/);
  assert.match(w, /gh workflow run required-test\.yml --ref "\$BRANCH"[^\n]*head_sha="\$HEAD_SHA"/);
  assert.match(w, /gh workflow run codeql\.yml --ref "\$BRANCH"/);
  assert.ok(w.indexOf('release-older') > w.indexOf('gh pr merge --auto'));
});

test('request noise is not a change, visible text is, and a real change survives the method switch', () => {
  const py = `
import runpy,hashlib
m=runpy.run_path('tools/regulatory-source-monitor.py',run_name='x')
s=m['stable_bytes']; h='text/html'
a=b'<html><script nonce="1">var b=1</script><p class="q1">Artikel&nbsp;1  geldt</p></html>'
b=b'<html><script nonce="2">var b=2</script><p class="q2">Artikel&nbsp;1 geldt</p></html>'
c=b'<html><p>Artikel 2 geldt</p></html>'
assert s(a,h)==s(b,h)
assert s(a,h)!=s(c,h)
assert m['legacy_stable_bytes'](a,h)!=m['legacy_stable_bytes'](b,h)
`;
  const r = spawnSync('python3', ['-c', py], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync('tools/regulatory-source-monitor.py', 'utf8'), /comparable=hashlib\.sha256\(result\['legacyStable'\]\)\.hexdigest\(\) if rebaseline else sha/);
});
