import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const council = readFileSync('supabase/functions/_shared/editorial-council-context.mjs', 'utf8');

test('the company council accepts a problem-signal ledger topic as the new source anchor', () => {
  assert.match(council, /een signaal uit entrepreneur_problem_sources \(topic niet in recent_company_posts\) telt als zulk een bronanker/);
});

test('the council still holds without any new factual anchor and never invents a customer case', () => {
  assert.match(council, /zonder nieuw feitelijk bronanker: HOLD en brononderzoek/);
  assert.match(council, /geen verzonnen klantcasus/);
  assert.match(council, /COMPANY_RECENT_OPERATIONAL_FRICTION_REPEAT/);
});

test('the editorial contract gate is not weakened by this change', () => {
  const gate = readFileSync('supabase/functions/_shared/company-linkedin-editorial-contract.mjs', 'utf8');
  assert.match(gate, /COMPANY_ENTREPRENEUR_PROBLEM_REQUIRED/);
  assert.match(gate, /COMPANY_RECENT_OPERATIONAL_FRICTION_REPEAT/);
});
