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
  assert.match(source, /!recentJoined\.includes\(clean\(x\.topic_key\)\.toLowerCase\(\)\)/);
});

test('the stored recommendation is not mutated and the editorial contract is untouched', () => {
  assert.ok(!/recommendation\.evidence\s*=/.test(source));
  const contract = readFileSync('supabase/functions/_shared/company-linkedin-editorial-contract.mjs', 'utf8');
  assert.match(contract, /COMPANY_RECENT_OPERATIONAL_FRICTION_REPEAT/);
});
