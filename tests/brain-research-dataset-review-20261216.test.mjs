import test from 'node:test';
import assert from 'node:assert/strict';
import { HERKOMST, ONDERZOEK, onderzoekGeverifieerd } from '../portal-v2/external-data.js';

test('the research dataset review is dated and states what was not rechecked', () => {
  const meta = HERKOMST.onderzoek;
  assert.ok(meta.peildatum >= '2026-12-16');
  assert.ok(meta.herzienUiterlijk > meta.peildatum);
  assert.ok(meta.voorbehoud.includes('niet opnieuw gecontroleerd'));
});

test('McKinsey cards cite the 2026 edition and were verified in this review', () => {
  const cards = ONDERZOEK.filter(item => item.bron.startsWith('McKinsey'));
  assert.equal(cards.length, 2);
  for (const card of cards) {
    assert.equal(card.jaar, 2026);
    assert.ok(card.bron.includes('augustus 2026'), card.bron);
  }
  assert.ok(onderzoekGeverifieerd().every(item => item.geverifieerd >= '2026-12-16'));
});
