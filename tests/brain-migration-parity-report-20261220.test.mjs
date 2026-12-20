import test from 'node:test';
import assert from 'node:assert/strict';
import {compareMigrationParity, gitIdentities, lockIdentities} from '../tools/delivery/migration-parity-report.mjs';

const a = {version: '20261201000000', name: 'alpha'};
const b = {version: '20261202000000', name: 'beta'};

test('identical sets are ok', () => {
  const r = compareMigrationParity({provider: [a, b], git: [a, b], lock: [a, b]});
  assert.equal(r.ok, true);
  assert.deepEqual(r.counts, {provider: 2, git: 2, lock: 2});
  assert.equal(r.latest.provider, b.version);
});

test('applied migration without lock row is named', () => {
  const r = compareMigrationParity({provider: [a, b], git: [a, b], lock: [a]});
  assert.deepEqual(r.findings.map(f => f.code), ['APPLIED_WITHOUT_LOCK_ROW']);
  assert.equal(r.findings[0].version, b.version);
});

test('applied without git source, and git file not applied', () => {
  const r = compareMigrationParity({provider: [a, b], git: [a], lock: [a, b]});
  assert.equal(r.findings[0].code, 'APPLIED_WITHOUT_GIT_SOURCE');
  const r2 = compareMigrationParity({provider: [a], git: [a, b], lock: [a]});
  assert.equal(r2.findings[0].code, 'GIT_FILE_NOT_APPLIED');
});

test('same version with another name is a mismatch, provider wins', () => {
  const r = compareMigrationParity({provider: [a], git: [{...a, name: 'other'}], lock: [{...a, name: 'third'}]});
  assert.deepEqual(r.findings.map(f => f.code).sort(), ['NAME_MISMATCH_GIT', 'NAME_MISMATCH_LOCK']);
});

test('lock row without provider row is flagged', () => {
  const r = compareMigrationParity({provider: [a], git: [a], lock: [a, b]});
  assert.equal(r.findings[0].code, 'LOCK_ROW_NOT_APPLIED');
});

test('an empty provider answer is never proof of parity', () => {
  assert.throws(() => compareMigrationParity({provider: [], git: [a], lock: [a]}), /PROVIDER_EMPTY_NOT_PROOF/);
  assert.throws(() => compareMigrationParity({provider: null, git: [a], lock: [a]}), /INPUT_INVALID/);
  assert.throws(() => compareMigrationParity({provider: [a, a], git: [a], lock: [a]}), /DUPLICATE_VERSION/);
});

test('repo git files and lock agree today (same check the provider side must match)', () => {
  const r = compareMigrationParity({provider: lockIdentities(), git: gitIdentities(), lock: lockIdentities()});
  assert.deepEqual(r.findings.filter(f => f.code !== 'GIT_FILE_NOT_APPLIED' && f.code !== 'APPLIED_WITHOUT_GIT_SOURCE'), []);
  assert.equal(r.counts.git, r.counts.lock);
});
