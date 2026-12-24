import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluatePrAdmissionPreflight } from '../tools/delivery/pr-admission-preflight.mjs';

const policy = JSON.parse(readFileSync(new URL('../config/powerhouse-delivery-hygiene-v1.json', import.meta.url), 'utf8'));
const SHA = 'a'.repeat(40);
const closure = [
  'brain/learning/x-v1.json',
  'docs/changes/x.md',
  'docs/development-ledger-events/x.md',
  'tests/brain-x.test.mjs',
];
const body = (scope, extra = '') => `## What\nx\n\nObligation-ID: engineering|x|y|20261224-v1\nDelivery-Lane: backend\nCandidate-Type: implementation\nBase-SHA: ${SHA}\nScope-Budget: 6\nChange-Scope: ${scope}\n${extra}`;
const run = (b, changedPaths, extra = {}) => evaluatePrAdmissionPreflight({ body: b, changedPaths, policy, ...extra });

test('a complete body with a matching diff passes without advisories', () => {
  const paths = [...closure, 'tools/delivery/x.mjs'];
  const result = run(body(paths.join(',')), paths);
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.advisories, []);
});

test('a changed file outside Change-Scope is SCOPE_CONTAMINATED', () => {
  const result = run(body(closure.join(',')), [...closure, 'site/page.html']);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes('SCOPE_CONTAMINATED'));
});

test('a Change-Scope split over two lines is named, not just contaminated', () => {
  const paths = [...closure, 'tools/delivery/x.mjs'];
  const split = body(`${closure[0]},${closure[1]}\n${closure[2]},${closure[3]},tools/delivery/x.mjs`);
  const result = run(split, paths);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes('CHANGE_SCOPE_VALUE_CONTINUES_ON_NEXT_LINE'));
  assert.ok(result.errors.includes('SCOPE_CONTAMINATED'));
});

test('missing metadata fields are listed with the same codes as admission', () => {
  const result = run('## What\nnothing', closure);
  assert.equal(result.ok, false);
  for (const code of ['OBLIGATION_ID_MISSING', 'DELIVERY_LANE_INVALID', 'CANDIDATE_TYPE_INVALID', 'BASE_SHA_INVALID', 'SCOPE_BUDGET_MISSING', 'CHANGE_SCOPE_NOT_UNIQUE']) {
    assert.ok(result.errors.includes(code), code);
  }
});

test('two Change-Scope lines are rejected', () => {
  const result = run(`${body(closure.join(','))}Change-Scope: ${closure[0]}\n`, closure);
  assert.ok(result.errors.includes('CHANGE_SCOPE_NOT_UNIQUE'));
});

test('exceeding Scope-Budget fails', () => {
  const paths = [...closure, 'a.mjs', 'b.mjs', 'c.mjs'];
  const result = run(body(paths.join(',')).replace('Scope-Budget: 6', 'Scope-Budget: 4'), paths);
  assert.ok(result.errors.includes('SCOPE_BUDGET_EXCEEDED'));
});

test('verification artifacts do not count toward scope or budget', () => {
  const paths = ['tools/delivery/x.mjs', 'tests/brain-x.test.mjs'];
  const result = run(body('tools/delivery/x.mjs').replace('Scope-Budget: 6', 'Scope-Budget: 1'), paths);
  assert.equal(result.ok, true);
});

test('advisories: missing closure set, unused declared path, base differs from merge base', () => {
  const paths = ['tools/delivery/x.mjs'];
  const result = run(body('tools/delivery/x.mjs,tools/delivery/typo.mjs'), paths, { mergeBaseSha: 'b'.repeat(40) });
  assert.equal(result.ok, true);
  const codes = result.advisories.map(item => item.code);
  assert.ok(codes.includes('CLOSURE_SET_INCOMPLETE'));
  assert.ok(codes.includes('DECLARED_PATH_NOT_CHANGED'));
  assert.ok(codes.includes('BASE_SHA_DIFFERS_FROM_MERGE_BASE'));
});

test('dependency lane is exempt from the closure-set advisory', () => {
  const dep = body('package.json').replace('Delivery-Lane: backend', 'Delivery-Lane: dependency').replace('implementation', 'dependency');
  const result = run(dep, ['package.json']);
  assert.equal(result.ok, true);
  assert.ok(!result.advisories.some(item => item.code === 'CLOSURE_SET_INCOMPLETE'));
});

test('the preflight reuses the real admission parsers, not a copy', () => {
  const source = readFileSync(new URL('../tools/delivery/pr-admission-preflight.mjs', import.meta.url), 'utf8');
  for (const name of ['parseDeliveryMetadata', 'validateDeliveryMetadata', 'parseDeclaredChangeScope', 'evaluateBranchHygiene']) {
    assert.match(source, new RegExp(`import[^;]*${name}`));
  }
});
