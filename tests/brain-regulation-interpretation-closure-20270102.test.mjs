import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { buildInterpretationBody, buildInterpretationFiles, planOlderInterpretations } from '../tools/delivery/regulatory-candidate-closure.mjs';
import { evaluatePrAdmissionPreflight } from '../tools/delivery/pr-admission-preflight.mjs';

const sha = c => c.repeat(40);
const published = { omnibusStatus: 's', deadlines: [{ date: '2027-08-02', label: 'a' }] };

test('the weekly interpretation carries a closure set and an admissible body', () => {
  const files = buildInterpretationFiles({ runId: '9', date: '2027-01-04', before: published, after: published });
  const paths = ['data/regelgeving.json', ...Object.keys(files)];
  const body = buildInterpretationBody({ runId: '9', baseSha: sha('a'), headSha: sha('b'), sourceStateSha: 'x', paths });
  const policy = JSON.parse(readFileSync('config/powerhouse-delivery-hygiene-v1.json', 'utf8'));
  assert.deepEqual(evaluatePrAdmissionPreflight({ body, changedPaths: paths, policy, mergeBaseSha: sha('a') }).errors, []);
  assert.match(files[paths[1]], /CONFIRMED/);
});

test('changed wording or dates are marked for review', () => {
  const after = { omnibusStatus: 's', deadlines: [{ date: '2027-09-01', label: 'a' }] };
  const files = buildInterpretationFiles({ runId: '9', date: '2027-01-04', before: published, after });
  const learning = JSON.parse(Object.values(files)[0]);
  assert.match(learning.evidence.verdict, /^REVIEW_REQUIRED/);
  assert.deepEqual(learning.evidence.dates_added, ['2027-09-01']);
});

test('the same dates keep the published wording, other dates do not', () => {
  const py = `
import runpy,datetime
b=runpy.run_path('tools/regulatory-interpretation-update.py',run_name='x')['bevestigd']
d=lambda *a:{'deadlines':[{'date':x} for x in a]}
t=datetime.date(2027,1,2)
old=d('2026-08-02','2027-08-02')
assert b(old,d('2027-08-02'),t) is True
assert b(old,d('2026-08-02','2027-08-02'),t) is True
assert b(old,d('2027-08-02','2027-09-01'),t) is False
assert b(old,d('2026-08-02'),t) is False
assert b({},d('2027-08-02'),t) is False
`;
  const r = spawnSync('python3', ['-B', '-c', py], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('only older candidates of the same writer are released and nothing merges itself', () => {
  const pr = (number, run, extra = {}) => ({ number, state: 'open', user: { login: 'github-actions[bot]' }, base: { ref: 'main' },
    head: { ref: 'writer/regelgeving-bijwerken/0123456789abcdef', sha: sha('c'), repo: { full_name: 'o/r' } },
    body: `Obligation-ID: regulatory-interpretation-${run}\nRegulatory-Candidate-Type: interpretation-review`, ...extra });
  const plan = planOlderInterpretations([pr(1, 5), pr(2, 9), pr(3, 12), pr(4, 4, { user: { login: 'someone' } })], { number: 2, runId: '9', repo: 'o/r' });
  assert.deepEqual(plan.map(p => p.number), [1]);
  const w = readFileSync('.github/workflows/regelgeving-bijwerken.yml', 'utf8');
  assert.match(w, /gh workflow run required-test\.yml/);
  assert.match(w, /gh workflow run codeql\.yml/);
  assert.doesNotMatch(w, /gh pr merge/);
});
