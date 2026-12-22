import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareEdgeFunctionParity, gitFunctionDirs} from '../tools/delivery/edge-function-parity-report.mjs';
import {declaredFunctions, resolveEdgeRuntimeFunctions} from '../tools/supabase/edge-runtime-scope.mjs';

const prov = (slug, verify_jwt = true) => ({slug, verify_jwt});

test('identical sets are ok', () => {
  const r = compareEdgeFunctionParity({provider: [prov('a'), prov('b')], gitDirs: ['a', 'b'], declared: ['a', 'b']});
  assert.equal(r.ok, true);
  assert.deepEqual(r.counts, {provider: 2, git: 2, declared: 2});
});

test('a Git function missing from config.toml is named as never auto-deployed', () => {
  const r = compareEdgeFunctionParity({provider: [prov('a'), prov('b', false)], gitDirs: ['a', 'b'], declared: ['a']});
  assert.deepEqual(r.findings.map(f => [f.code, f.slug]), [['UNDECLARED_NEVER_AUTO_DEPLOYED', 'b']]);
  assert.equal(r.summary.undeclared, 1);
});

test('source changed after deploy is a stronger class, only when the caller proves it', () => {
  const r = compareEdgeFunctionParity({provider: [prov('a')], gitDirs: ['a'], declared: [], changedAfterDeploy: ['a']});
  assert.equal(r.findings[0].code, 'UNDECLARED_SOURCE_CHANGED_AFTER_DEPLOY');
  assert.equal(r.summary.undeclaredChangedAfterDeploy, 1);
});

test('provider-only functions are named and public ones are counted', () => {
  const r = compareEdgeFunctionParity({provider: [prov('a'), prov('x', false), prov('y', true)], gitDirs: ['a'], declared: ['a']});
  assert.deepEqual(r.findings.map(f => f.slug), ['x', 'y']);
  assert.equal(r.summary.providerOnly, 2);
  assert.equal(r.summary.providerOnlyPublic, 1);
});

test('declared without source or without provider is flagged', () => {
  const r = compareEdgeFunctionParity({provider: [prov('a')], gitDirs: ['a'], declared: ['a', 'ghost']});
  assert.deepEqual(r.findings.map(f => f.code).sort(), ['DECLARED_NOT_IN_PROVIDER', 'DECLARED_WITHOUT_SOURCE']);
});

test('an empty provider answer is never proof of parity', () => {
  assert.throws(() => compareEdgeFunctionParity({provider: [], gitDirs: ['a'], declared: ['a']}), /PROVIDER_EMPTY_NOT_PROOF/);
  assert.throws(() => compareEdgeFunctionParity({provider: null, gitDirs: [], declared: []}), /INPUT_INVALID/);
  assert.throws(() => compareEdgeFunctionParity({provider: [prov('a'), prov('a')], gitDirs: [], declared: []}), /DUPLICATE_SLUG/);
});

// Ratchet: every Edge function directory must be declared in supabase/config.toml,
// because only declared functions are deployed from protected main. The list
// below is the debt measured on 2026-12-22 (provider readback: these 15 were last
// deployed before their source changed or were never redeployed). It may only
// shrink: declare a function, then delete it here. Never add a name.
const UNDECLARED_DEBT = [
  'bg-buffer-sync', 'bg-ga4-sync', 'bg-master-control', 'brain-operating-authority',
  'brain-runtime-metric-ingest', 'content-operations', 'db-pooler-introspect-v1',
  'powerhouse-composio-instagram-setup', 'powerhouse-growth-tools', 'powerhouse-human-sales-composer',
  'powerhouse-meta-instagram-setup', 'powerhouse-revenue-intelligence', 'powerhouse-runtime',
  'powerhouse-system-map-inventory', 'resource-usage-eu',
];

test('ratchet: no new Edge function directory without a config.toml declaration', () => {
  const declared = new Set(declaredFunctions(readFileSync('supabase/config.toml', 'utf8')));
  const undeclared = gitFunctionDirs().filter(s => !declared.has(s));
  const added = undeclared.filter(s => !UNDECLARED_DEBT.includes(s));
  assert.deepEqual(added, [], 'declare new functions in supabase/config.toml with the intended verify_jwt');
  const repaid = UNDECLARED_DEBT.filter(s => !undeclared.includes(s));
  assert.deepEqual(repaid, [], 'remove repaid functions from UNDECLARED_DEBT so the debt only shrinks');
});

test('commercial-lead-ingest is declared with the provider verify_jwt and a deploy scope', () => {
  const cfg = readFileSync('supabase/config.toml', 'utf8');
  const section = cfg.split('[functions.commercial-lead-ingest]')[1]?.split(/\n\[/)[0] || '';
  assert.match(section, /verify_jwt = false/);
  assert.match(section, /entrypoint = "\.\/functions\/commercial-lead-ingest\/index\.ts"/);
  const scope = resolveEdgeRuntimeFunctions({changedPaths: ['supabase/functions/commercial-lead-ingest/index.ts'], configText: cfg});
  assert.deepEqual(scope, ['commercial-lead-ingest']);
});
