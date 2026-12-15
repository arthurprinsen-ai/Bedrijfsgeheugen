import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');
const start = source.indexOf("pending.channel==='linkedin_company') {\n      if (!companyTrackingUrl");
const gate = source.slice(start, source.indexOf('const finalTextHash', start));

test('a company source that fails the editorial gate is skipped so the next run picks another', () => {
  assert.match(gate, /status:'skipped'/);
  assert.match(gate, /\.eq\('status','suggested'\)/);
  assert.match(gate, /powerhouse_content_recommendations/);
});

test('skipping is fail-open and the gate still throws afterwards', () => {
  assert.match(gate, /COMPANY_REJECTED_SOURCE_SKIP_FAILED/);
  const skipAt = gate.indexOf("status:'skipped'");
  const throwAt = gate.indexOf("throw new Error('COMPANY_EDITORIAL_CONTRACT_FAILED:'");
  assert.ok(skipAt > -1 && throwAt > skipAt);
});

test('the gate is not weakened: violations are cleared only by a revision that passes', () => {
  const clears = [...gate.matchAll(/editorialViolations\s*=\s*\[\]/g)];
  assert.equal(clears.length, 1);
  assert.match(gate, /revisedViolations\.length===0\)\s*\{\s*bodyText=revised;[^\n]*editorialViolations=\[\];/);
});
