import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('twinfield-koppeling.html', 'utf8');
const cache = JSON.parse(readFileSync('config/bg-static-i18n-en.d/twinfield-duration-owner-faq-2026-12-25.json', 'utf8'));
const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
const faq = ld['@graph'].find((n) => n['@type'] === 'FAQPage');

for (const pattern of [/Hoe lang duurt het bouwen van een Twinfield-koppeling\?/, /Wie is eigenaar van de Twinfield-koppeling\?/]) {
  test(`FAQ ${pattern} is visible and mirrored in the FAQPage structured data`, () => {
    const q = faq.mainEntity.find((e) => pattern.test(e.name));
    assert.ok(q, 'question present in JSON-LD');
    assert.ok(html.includes(`<h3>${q.name}</h3><p>${q.acceptedAnswer.text}</p>`), 'same text visible on the page');
  });
}

test('existing Twinfield answers and the primary booking CTA stay unchanged', () => {
  assert.match(html, /Wat kost een Twinfield koppeling\?/);
  assert.match(html, /data-money-primary href="\/frisse-blik"/);
  assert.equal(faq.mainEntity.length, 7);
});

test('every new Dutch string has an English translation', () => {
  for (const [k, v] of Object.entries(cache)) {
    assert.ok(html.includes(k), `source string missing: ${k.slice(0, 40)}`);
    assert.ok(v && v !== k);
  }
});
