import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {planLockAppend, appendLockRows} from '../tools/delivery/migration-parity-report.mjs';

const a = {version: '20261201000000', name: 'alpha'};
const b = {version: '20261202000000', name: 'beta'};
const c = {version: '20261203000000', name: 'gamma'};

test('plans exactly the missing lock row when Git has the file', () => {
  const {rows} = planLockAppend({provider: [a, b], git: [a, b], lock: [a]});
  assert.deepEqual(rows, [b]);
});

test('plans nothing when lock is already complete', () => {
  assert.deepEqual(planLockAppend({provider: [a], git: [a], lock: [a]}).rows, []);
});

test('refuses when the SQL file is not in Git or other drift exists', () => {
  assert.throws(() => planLockAppend({provider: [a, b], git: [a], lock: [a]}), /APPEND_REFUSED:APPLIED_WITHOUT_GIT_SOURCE/);
  assert.throws(() => planLockAppend({provider: [a], git: [a], lock: [a, b]}), /APPEND_REFUSED:LOCK_ROW_NOT_APPLIED/);
  assert.throws(() => planLockAppend({provider: [a, b], git: [a, {...b, name: 'x'}], lock: [a]}), /APPEND_REFUSED:NAME_MISMATCH_GIT/);
});

test('refuses to insert a row before the newest lock row', () => {
  assert.throws(() => planLockAppend({provider: [a, b, c], git: [a, b, c], lock: [a, c]}), /OUT_OF_ORDER:20261202000000/);
});

test('an empty provider answer is still never proof', () => {
  assert.throws(() => planLockAppend({provider: [], git: [a], lock: [a]}), /PROVIDER_EMPTY_NOT_PROOF/);
});

test('appending keeps existing rows byte-identical and needs a UTC timestamp', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lock-'));
  const f = join(dir, 'lock.json');
  writeFileSync(f, JSON.stringify({source: 'supabase_migration_history', applied: [a], project_ref: 'x', captured_at: '2026-12-01T00:00:00.000000Z'}, null, 2) + '\n');
  assert.throws(() => appendLockRows(f, [b], 'yesterday'), /CAPTURED_AT_REQUIRED/);
  assert.equal(appendLockRows(f, [], undefined), false);
  assert.equal(appendLockRows(f, [b], '2026-12-02T10:00:00.000000Z'), true);
  const doc = JSON.parse(readFileSync(f, 'utf8'));
  assert.deepEqual(doc.applied, [a, b]);
  assert.equal(doc.captured_at, '2026-12-02T10:00:00.000000Z');
  assert.equal(doc.project_ref, 'x');
});
