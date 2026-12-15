import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');

test('company posts get one ledger anchor that replaces the conflicting news source in the model view only', () => {
  assert.match(source, /companyLedgerAnchor=personalEntrepreneurProblemSources\.find\(/);
  assert.match(source, /pending\.channel==='linkedin_company'&&personalEntrepreneurProblemSources\.length/);
  assert.match(source, /source_kind:'entrepreneur_problem_ledger'/);
  assert.match(source, /replaced_news_source_url/);
  assert.match(source, /recommendation:companyRecommendationView,mira_entrepreneur_context/);
});

test('anchor skips topics that already appear in recent company posts', () => {
  assert.match(source, /companyLedgerAnchor=personalEntrepreneurProblemSources\.find\(\(x:any\)=>!topicUsed\(x\.topic_key\)\)/);
  assert.match(source, /replace\(\/-\/g,' '\)/);
});

test('the stored recommendation is not mutated and the editorial contract is untouched', () => {
  assert.ok(!/recommendation\.evidence\s*=/.test(source));
  const contract = readFileSync('supabase/functions/_shared/company-linkedin-editorial-contract.mjs', 'utf8');
  assert.match(contract, /COMPANY_RECENT_OPERATIONAL_FRICTION_REPEAT/);
});

test('company posts only read business-owner problem families, never consumer frictions', () => {
  assert.match(source, /if\(pending\.channel==='linkedin_company'\)problemQuery=problemQuery\.in\('topic_key',COMPANY_BUSINESS_PROBLEM_TOPICS\)/);
  const list = source.match(/COMPANY_BUSINESS_PROBLEM_TOPICS=\[([^\]]+)\]/)[1];
  for (const topic of ['debiteuren', 'kennisoverdracht', 'capaciteitsplanning', 'klantverlies']) assert.ok(list.includes(topic));
  for (const consumer of ['bezorging-en-pakketten', 'parkeren-en-apps', 'wachtwoord-en-inloggen', 'schoolapps-en-oudercommunicatie']) assert.ok(!list.includes(consumer));
});
