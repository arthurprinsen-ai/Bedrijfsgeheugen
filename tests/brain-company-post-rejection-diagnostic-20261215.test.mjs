import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');
const gate = source.slice(source.indexOf("pending.channel==='linkedin_company') {"));

test('company contract failure keeps the gate and reports a bounded diagnostic', () => {
  const throwSite = gate.slice(gate.indexOf('if(editorialViolations.length){'), gate.indexOf('const finalTextHash'));
  assert.match(throwSite, /COMPANY_EDITORIAL_CONTRACT_FAILED:/);
  assert.match(throwSite, /words=/);
  assert.match(throwSite, /chars=/);
  assert.match(throwSite, /\.slice\(0,120\)/);
  assert.match(throwSite, /throw new Error/);
});

test('rejected company drafts are never published around the gate', () => {
  assert.doesNotMatch(gate.slice(0, gate.indexOf('const finalTextHash')), /editorialViolations\s*=\s*\[\]\s*;\s*\}\s*if\(!editorialViolations/);
});
