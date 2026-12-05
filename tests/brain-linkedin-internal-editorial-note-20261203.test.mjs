import test from 'node:test';
import assert from 'node:assert/strict';
import {personalEditorialViolations} from '../supabase/functions/_shared/personal-linkedin-editorial-contract.mjs';
import {companyEditorialViolations} from '../supabase/functions/_shared/company-linkedin-editorial-contract.mjs';

const note = 'Geen claim over uitgevoerde projecten of behaalde resultaten.';
const personal = body => personalEditorialViolations(body, {ai_native_builder_story_verified:true}).map(item => item.code);
const company = body => companyEditorialViolations(body).map(item => item.code);

test('both editors reject the observed internal note including when appended onto one paragraph', () => {
  for (const gap of [' ', '\n\n']) {
    assert.ok(personal('Ik kies een aparte checklist voor twee rollen.' + gap + note).includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
    assert.ok(company('Een klant wacht langer op duidelijkheid.' + gap + note).includes('COMPANY_EDITORIAL_INTERNAL_NOTE'));
  }
  assert.ok(personal('No claim about completed projects or achieved results.').includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
});

test('ordinary qualifications remain usable so readers can distinguish a proposal from a result', () => {
  const body = 'Ik zou dit eerst als proef uitvoeren. De behaalde resultaten zijn nog onbekend.';
  assert.ok(!personal(body).includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
  assert.ok(!company(body).includes('COMPANY_EDITORIAL_INTERNAL_NOTE'));
});
