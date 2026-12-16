import test from 'node:test';
import assert from 'node:assert/strict';
import { HERKOMST, ONDERZOEK, onderzoekTeVerifieren } from '../portal-v2/external-data.js';

const card = start => ONDERZOEK.find(item => item.cijfer === start);
const text = JSON.stringify(ONDERZOEK);

test('every hard figure in the research cards is dated and verified', () => {
  assert.equal(onderzoekTeVerifieren().length, 0);
  for (const figure of ['3,3% van de omzet', '80%+', '79%', '89%', '€ 24.999', '± 7%']) {
    assert.equal(card(figure)?.geverifieerd >= '2026-12-16', true, figure);
  }
});

test('claims that the sources do not support are gone', () => {
  for (const claim of ['RAND meet', 'rond 30%', 'plek één', 'opleidingskosten vergoed', 'een derde van de kosten', 'TNO en de universiteiten', '€ 71,9']) {
    assert.equal(text.includes(claim), false, claim);
  }
  assert.ok(HERKOMST.onderzoek.voorbehoud.includes('niet opnieuw gecontroleerd'));
});
