import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('afas-koppeling.html', 'utf8');
const cache = JSON.parse(readFileSync('config/bg-static-i18n-en.d/afas-switch-faq-2026-12-23.json', 'utf8'));
const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
const faq = ld['@graph'].find((n) => n['@type'] === 'FAQPage');

test('the switch FAQ is visible and mirrored in the FAQPage structured data', () => {
  const q = faq.mainEntity.find((e) => /later van pakket wisselen/.test(e.name));
  assert.ok(q);
  assert.ok(html.includes(`<h3>${q.name}</h3><p>${q.acceptedAnswer.text}</p>`));
});

test('the existing AFAS replacement answer and the primary booking CTA stay unchanged', () => {
  assert.match(html, /<h3>Moeten we AFAS vervangen\?<\/h3>/);
  assert.match(html, /3\.500/);
});

test('every new Dutch string has an English translation', () => {
  for (const [k, v] of Object.entries(cache)) {
    assert.ok(html.includes(k));
    assert.ok(v && v !== k);
  }
});
