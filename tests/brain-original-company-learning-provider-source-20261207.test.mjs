import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { verifyOriginalCompanyProviderSource } from '../tools/supabase/verify-original-company-learning-provider-source.mjs';

const functionName = 'bg-social-metrics-sync';
const commit = 'a'.repeat(40);
const bundleHash = 'b'.repeat(64);
const helperPath = 'tools/supabase/verify-original-company-learning-provider-source.mjs';
const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const workflowPath = path.join(repositoryRoot, '.github/workflows/supabase-edge-production-authority.yml');
const entrypoint = "import { value } from '../_shared/linked-company-analytics.mjs';\nexport { value };\n";
const sharedSource = "export const value = 'current synthetic observation';\n";
const metadata = { slug: functionName, status: 'ACTIVE', version: 7, ezbr_sha256: bundleHash };

function fixture(t, { providerShared = sharedSource, before = metadata, after = metadata } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'original-company-provider-source-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const sourceFunctions = path.join(root, 'supabase/functions');
  const downloadRoot = path.join(root, 'download');
  const providerFunctions = path.join(downloadRoot, 'supabase/functions');
  for (const base of [sourceFunctions, providerFunctions]) {
    mkdirSync(path.join(base, functionName), { recursive: true });
    mkdirSync(path.join(base, '_shared'), { recursive: true });
    writeFileSync(path.join(base, functionName, 'index.ts'), entrypoint);
  }
  writeFileSync(path.join(sourceFunctions, '_shared/linked-company-analytics.mjs'), sharedSource);
  if (providerShared !== null) writeFileSync(path.join(providerFunctions, '_shared/linked-company-analytics.mjs'), providerShared);
  writeFileSync(path.join(downloadRoot, 'provider-before.json'), JSON.stringify(before));
  writeFileSync(path.join(downloadRoot, 'provider-after-fixture.json'), JSON.stringify(after));
  mkdirSync(path.join(root, '.artifacts/supabase-edge-production-readback/provider'), { recursive: true });
  mkdirSync(path.join(root, 'tmp'), { recursive: true });
  if (existsSync(path.join(repositoryRoot, helperPath))) {
    mkdirSync(path.join(root, 'tools/supabase'), { recursive: true });
    copyFileSync(path.join(repositoryRoot, helperPath), path.join(root, helperPath));
  }
  return { root, sourceFunctions, downloadRoot, providerFunctions };
}

function runActualWorkflowComparison(files) {
  const workflow = readFileSync(workflowPath, 'utf8');
  const start = workflow.indexOf('              source_root="supabase/functions/$fn"');
  const end = workflow.indexOf('            done < /tmp/functions.txt', start);
  assert.ok(start >= 0 && end > start, 'The actual original per-function comparison must exist');
  // Only relocate the workflow's two fixed /tmp list files for test isolation.
  // Execute its actual branches, cmp calls and helper invocation unchanged.
  const comparison = workflow.slice(start, end).replace(/^ {14}/gm, '')
    .replaceAll('"/tmp/$fn-', '"$fixture_tmp/$fn-');
  const script = `set -euo pipefail
fn=bg-social-metrics-sync
root="$download_root"
attempt_ok=true
capture_company_provider_metadata() { cp "$root/provider-after-fixture.json" "$1"; }
for original_function in 1; do
${comparison}
done
[ "$attempt_ok" = true ] || exit 78
`;
  return spawnSync('bash', ['-c', script], {
    cwd: files.root,
    env: { PATH: process.env.PATH, GITHUB_SHA: commit, download_root: files.downloadRoot, fixture_tmp: path.join(files.root, 'tmp') },
    encoding: 'utf8',
    timeout: 5000,
  });
}

test('the actual authority comparison rejects an old shared helper despite identical entrypoints', t => {
  const files = fixture(t, { providerShared: "export const value = 'old synthetic observation';\n" });
  const result = runActualWorkflowComparison(files);
  assert.equal(result.status, 78, `A stale shared helper must keep provider parity unproven: ${result.stdout}${result.stderr}`);
  assert.match(result.stderr, /PROVIDER_SOURCE_MISMATCH/);
  assert.match(result.stderr, /_shared\/linked-company-analytics\.mjs/);
  assert.equal(readFileSync(path.join(files.downloadRoot, 'original-company-learning-source-parity.json'), 'utf8'), '');
});

test('the actual authority comparison rejects a missing shared helper', t => {
  const result = runActualWorkflowComparison(fixture(t, { providerShared: null }));
  assert.equal(result.status, 78);
  assert.match(result.stderr, /PROVIDER_FILE_UNREADABLE/);
});

for (const [label, after] of [
  ['changed version', { ...metadata, version: 8 }],
  ['changed bundle hash', { ...metadata, ezbr_sha256: 'c'.repeat(64) }],
  ['inactive provider', { ...metadata, status: 'REMOVED' }],
  ['another function', { ...metadata, slug: 'synthetic-other-function' }],
]) {
  test(`the actual authority rejects matching source with ${label}`, t => {
    const result = runActualWorkflowComparison(fixture(t, { after }));
    assert.equal(result.status, 78);
    assert.match(result.stderr, /PROVIDER_IDENTITY_(?:CHANGED|INVALID)/);
  });
}

test('the actual authority keeps its existing entrypoint comparison', t => {
  const files = fixture(t);
  writeFileSync(path.join(files.providerFunctions, functionName, 'index.ts'), '// different synthetic entrypoint\n');
  const result = runActualWorkflowComparison(files);
  assert.equal(result.status, 78);
  assert.equal(existsSync(path.join(files.downloadRoot, 'original-company-learning-source-parity.json')), false);
});

test('matching real files and stable ACTIVE identity produce only a commit-bound source receipt', t => {
  const files = fixture(t);
  const result = runActualWorkflowComparison(files);
  assert.equal(result.status, 0, result.stderr);
  const receipt = JSON.parse(readFileSync(path.join(files.downloadRoot, 'original-company-learning-source-parity.json'), 'utf8'));
  assert.deepEqual(receipt, {
    contract: 'original-company-learning-provider-source-v1',
    result: 'BYTE_FOR_BYTE_STABLE_PROVIDER',
    protected_main_sha: commit,
    function: functionName,
    provider_status: 'ACTIVE',
    provider_version: metadata.version,
    runtime_sha256: bundleHash,
    files: [
      { path: `${functionName}/index.ts`, source_sha256: createHash('sha256').update(entrypoint).digest('hex'), provider_sha256: createHash('sha256').update(entrypoint).digest('hex') },
      { path: '_shared/linked-company-analytics.mjs', source_sha256: createHash('sha256').update(sharedSource).digest('hex'), provider_sha256: createHash('sha256').update(sharedSource).digest('hex') },
    ],
  });
  assert.equal(JSON.stringify(receipt).includes(files.root), false);
  assert.equal(JSON.stringify(receipt).includes(sharedSource.trim()), false);
});

test('missing or malformed identity and commit cannot become source proof', t => {
  const files = fixture(t);
  const base = { sourceFunctionsRoot: files.sourceFunctions, providerFunctionsRoot: files.providerFunctions, before: metadata, after: metadata, commit };
  for (const before of [null, {}, { ...metadata, status: 'INACTIVE' }, { ...metadata, version: '7' }, { ...metadata, version: 0 }, { ...metadata, ezbr_sha256: 'b'.repeat(63) }, { ...metadata, ezbr_sha256: [bundleHash] }]) {
    assert.throws(() => verifyOriginalCompanyProviderSource({ ...base, before }), /PROVIDER_IDENTITY_INVALID/);
  }
  for (const invalidCommit of ['', 'a'.repeat(39), 'a'.repeat(41), 'main', [commit]]) {
    assert.throws(() => verifyOriginalCompanyProviderSource({ ...base, commit: invalidCommit }), /PROTECTED_COMMIT_INVALID/);
  }
});

test('missing source and a provider symlink cannot impersonate unpacked provider bytes', t => {
  const files = fixture(t);
  const args = { sourceFunctionsRoot: files.sourceFunctions, providerFunctionsRoot: files.providerFunctions, before: metadata, after: metadata, commit };
  const providerHelper = path.join(files.providerFunctions, '_shared/linked-company-analytics.mjs');
  const sourceHelper = path.join(files.sourceFunctions, '_shared/linked-company-analytics.mjs');
  rmSync(providerHelper);
  symlinkSync(sourceHelper, providerHelper);
  assert.throws(() => verifyOriginalCompanyProviderSource(args), /PROVIDER_FILE_NOT_REGULAR/);
  rmSync(sourceHelper);
  assert.throws(() => verifyOriginalCompanyProviderSource(args), /SOURCE_FILE_UNREADABLE/);
  const parentLink = fixture(t);
  const providerShared = path.join(parentLink.providerFunctions, '_shared');
  rmSync(providerShared, { recursive: true });
  symlinkSync(path.join(parentLink.sourceFunctions, '_shared'), providerShared, 'dir');
  assert.throws(() => verifyOriginalCompanyProviderSource({
    ...args, sourceFunctionsRoot: parentLink.sourceFunctions, providerFunctionsRoot: parentLink.providerFunctions,
  }), /PROVIDER_FILE_NOT_REGULAR/);
});

test('a missing metadata file fails without printing paths, source, or credentials', t => {
  const files = fixture(t);
  rmSync(path.join(files.downloadRoot, 'provider-before.json'));
  const result = runActualWorkflowComparison(files);
  assert.equal(result.status, 78);
  const failure = JSON.parse(result.stderr.trim());
  assert.deepEqual(failure, { function: functionName, result: 'UNPROVEN', reason: 'SOURCE_PROOF_INPUT_UNREADABLE' });
  assert.equal(result.stderr.includes(files.root), false);
});

function runActualMetadataCapture(files, response) {
  const workflow = readFileSync(workflowPath, 'utf8');
  const functionStart = workflow.indexOf('          capture_company_provider_metadata() {');
  const start = workflow.indexOf("          import fs from 'node:fs';", functionStart);
  const end = workflow.indexOf('          NODE', start);
  assert.ok(functionStart >= 0 && start > functionStart && end > start);
  const actual = workflow.slice(start, end).replace(/^ {10}/gm, '');
  const prelude = `
const fixtureResponse = JSON.parse(process.env.ORIGINAL_COMPANY_PROVIDER_FIXTURE_RESPONSE);
globalThis.fetch = async (url, options) => {
  if (url !== 'https://api.supabase.com/v1/projects/synthetic-project/functions/bg-social-metrics-sync') throw new Error('unexpected URL');
  if (options.headers.authorization !== 'Bearer synthetic-private-token' || !(options.signal instanceof AbortSignal)) throw new Error('unexpected request');
  return { ok: fixtureResponse.status === 200, status: fixtureResponse.status, json: async () => fixtureResponse.body };
};
`;
  const destination = path.join(files.downloadRoot, 'captured-metadata.json');
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', prelude + actual], {
    env: {
      PROJECT_REF: 'synthetic-project', SUPABASE_ACCESS_TOKEN: 'synthetic-private-token', PROVIDER_METADATA_FILE: destination,
      ORIGINAL_COMPANY_PROVIDER_FIXTURE_RESPONSE: JSON.stringify(response),
    },
    encoding: 'utf8', timeout: 5000,
  });
  return { ...result, destination };
}

test('the actual metadata reader retains only original identity fields', t => {
  const result = runActualMetadataCapture(fixture(t), { status: 200, body: { ...metadata, unrelated: 'synthetic-private-payload' } });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(result.destination, 'utf8')), metadata);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});

test('the actual metadata reader stops on authorization refusal without exposing payload or token', t => {
  const result = runActualMetadataCapture(fixture(t), { status: 403, body: { message: 'synthetic-private-payload' } });
  assert.equal(result.status, 78);
  assert.equal(existsSync(result.destination), false);
  assert.deepEqual(JSON.parse(result.stderr), { function: functionName, result: 'PROVIDER_METADATA_HTTP_403' });
  assert.equal(result.stderr.includes('synthetic-private'), false);
  assert.equal(result.stdout, '');
});
