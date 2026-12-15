import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');

test('the company channel reads the same canonical problem-signal ledger as the personal builder, read-only', () => {
  assert.match(source, /const problemContextChannel=personalBuilder\|\|pending\.channel==='linkedin_company';/);
  assert.match(source, /if\(problemContextChannel\)\{\s*try\{[\s\S]{0,900}?await problemQuery/);
  assert.match(source, /\.from\('powerhouse_mira_problem_signals_v1'\)/);
  const reads = source.match(/powerhouse_mira_problem_signals_v1/g) || [];
  assert.equal(reads.length >= 1, true);
  assert.ok(!/powerhouse_mira_problem_signals_v1'\)\s*\.(insert|update|upsert|delete)/.test(source));
});

test('problem sources reach the model for company posts and stay external context only', () => {
  assert.match(source, /entrepreneur_problem_sources:problemContextChannel\?personalEntrepreneurProblemSources:null/);
  assert.match(source, /evidence_role:'EXTERNAL_ENTREPRENEUR_FRICTION_CONTEXT_ONLY'/);
  assert.match(source, /proof_of_arthur_experience:false/);
});

test('the company brief tells the model to use one fresh problem and never treat it as a customer result', () => {
  const at = source.indexOf('Gebruik entrepreneur_problem_sources als herkenbare mkb-frictie');
  assert.ok(at > -1);
  const sentence = source.slice(at, at + 420);
  assert.match(sentence, /niet in recent_company_posts/);
  assert.match(sentence, /nooit bewijs van een klantresultaat/);
});

test('the editorial gate is not weakened by this change', () => {
  const contract = readFileSync('supabase/functions/_shared/company-linkedin-editorial-contract.mjs', 'utf8');
  assert.match(contract, /COMPANY_ENTREPRENEUR_PROBLEM_REQUIRED/);
  assert.match(contract, /COMPANY_BUSINESS_CONSEQUENCE_REQUIRED/);
  assert.match(contract, /words<70 \|\| words>175/);
});
