import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCandidateBody, planFollowUp, rebindBody } from '../tools/delivery/regulatory-candidate-closure.mjs';

const names = ['test', 'hygiene / admission', 'CodeQL javascript-typescript', 'CodeQL python'];
const green = names.map((name, id) => ({ id, name, status: 'completed', conclusion: 'success' }));
const pr = { state: 'open', merged: false };
const sha = c => c.repeat(40);

test('a green candidate behind main is updated, never merged past a check', () => {
  assert.equal(planFollowUp({ pr, checks: green, behindBy: 2, updates: 0 }), 'UPDATE');
  assert.equal(planFollowUp({ pr, checks: green, behindBy: 0, updates: 0 }), 'WAIT');
  assert.equal(planFollowUp({ pr, checks: green.slice(1), behindBy: 2, updates: 0 }), 'WAIT');
  assert.equal(planFollowUp({ pr, checks: green, behindBy: 2, updates: 3 }), 'UPDATE_LIMIT');
});

test('the newest result of a check counts and a failure stops the run', () => {
  const red = { id: 9, name: 'test', status: 'completed', conclusion: 'failure' };
  assert.equal(planFollowUp({ pr, checks: [...green, red], behindBy: 2, updates: 0 }), 'FAILED');
  assert.equal(planFollowUp({ pr, checks: [{ ...red, id: -1 }, ...green], behindBy: 2, updates: 0 }), 'UPDATE');
  assert.equal(planFollowUp({ pr: { state: 'closed', merged: true }, checks: [], behindBy: 0, updates: 0 }), 'MERGED');
});

test('the body is bound to the new head and base', () => {
  const body = buildCandidateBody({ runId: '1', baseSha: sha('a'), headSha: sha('b'), paths: ['data/regulatory-source-state.json'] });
  const next = rebindBody(body, { baseSha: sha('c'), headSha: sha('d') });
  assert.doesNotMatch(next, /a{40}|b{40}/);
  assert.match(next, /^Writer-Lease-Head: d{40}$/m);
  assert.throws(() => rebindBody('x', { baseSha: sha('c'), headSha: sha('d') }), /BODY_FIELD_MISSING/);
});

test('recovery starts when checks finish, from protected main, with one run pending', () => {
  const w = readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml', 'utf8');
  assert.match(w, /workflow_run:\n    workflows: \['Required test'\]\n    types: \[completed\]/);
  assert.match(w, /github\.event_name == 'workflow_run' \|\|/);
  assert.match(w, /cancel-in-progress: false/);
  assert.doesNotMatch(w, /workflow_run\.(head_sha|head_branch)/);
});
