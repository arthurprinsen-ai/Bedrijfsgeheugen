import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const council = readFileSync('supabase/functions/_shared/editorial-council-context.mjs', 'utf8');

test('the company council accepts a problem-signal ledger topic as the new source anchor', () => {
  assert.match(council, /een signaal uit entrepreneur_problem_sources \(topic niet in recent_company_posts\) telt als zulk een bronanker/);
});

test('the council still holds without any new factual anchor and never invents a customer case', () => {
  assert.match(council, /HOLD en brononderzoek/);
  assert.match(council, /geen verzonnen klantcasus/);
  assert.match(council, /COMPANY_RECENT_OPERATIONAL_FRICTION_REPEAT/);
});

test('the editorial contract gate is not weakened by this change', () => {
  const gate = readFileSync('supabase/functions/_shared/company-linkedin-editorial-contract.mjs', 'utf8');
  assert.match(gate, /COMPANY_ENTREPRENEUR_PROBLEM_REQUIRED/);
  assert.match(gate, /COMPANY_RECENT_OPERATIONAL_FRICTION_REPEAT/);
});

test('with filled problem sources the council forbids a hold or a no-source note', () => {
  assert.match(council, /Is entrepreneur_problem_sources gevuld, dan geldt GEEN HOLD/);
  assert.match(council, /nooit een melding dat er geen bron is/);
  assert.match(council, /Alleen zonder enig anker \(lege entrepreneur_problem_sources\): HOLD en brononderzoek/);
});

test('the company pre-generation gate names the problem sources as the source anchor', () => {
  assert.match(council, /ondernemersprobleem uit entrepreneur_problem_sources \(gevuld betekent: bronanker aanwezig/);
  assert.match(council, /Lever echt bronanker en nieuwe bronfamilie voor de oorspronkelijke reviewer/);
});
