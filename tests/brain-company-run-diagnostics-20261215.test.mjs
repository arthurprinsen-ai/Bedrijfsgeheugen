import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');

test('company contract failure detail shows what the model was given', () => {
  assert.match(source, /\|ctx=anchor:\$\{clean\(companyLedgerAnchor\?\.topic_key\)\|\|'none'\};sources:\$\{personalEntrepreneurProblemSources\.length\}/);
  assert.match(source, /input_chars:\$\{JSON\.stringify\(artifactInput\)\.length\}/);
  assert.match(source, /brief_head:/);
});

test('diagnostics do not change the contract codes', () => {
  assert.match(source, /throw new Error\('COMPANY_EDITORIAL_CONTRACT_FAILED:'\+editorialViolations\.map\(\(v:any\)=>v\.code\)\.join\(','\)\+diag\)/);
});
