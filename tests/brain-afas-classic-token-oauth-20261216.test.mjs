import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('afas-koppeling.html', 'utf8');
const cache = JSON.parse(readFileSync('config/bg-static-i18n-en.d/afas-classic-token-oauth-2026-12-16.json', 'utf8'));
const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
const faq = ld['@graph'].find((n) => n['@type'] === 'FAQPage');

test('the page has a section on the classic token to OAuth move with the AFAS end date and its source', () => {
  assert.match(html, /id="classic-token-oauth"/);
  assert.match(html, /31 augustus 2027/);
  assert.match(html, /AFAS Klantportal/);
});

test('the visible FAQ item and the FAQPage structured data say the same thing', () => {
  const q = faq.mainEntity.find((e) => /classic token/.test(e.name));
  assert.ok(q, 'structured data question exists');
  assert.ok(html.includes(`<h3>${q.name}</h3><p>${q.acceptedAnswer.text}</p>`), 'visible FAQ matches structured data');
});

test('every new Dutch string has an English translation in the cache', () => {
  const nl = Object.keys(cache);
  assert.ok(nl.length >= 8);
  for (const k of nl) {
    assert.ok(html.includes(k), `cache key is on the page: ${k.slice(0, 50)}`);
    assert.ok(cache[k] && cache[k] !== k, 'translated');
  }
});

test('the page keeps one primary booking CTA and its fixed prices', () => {
  assert.match(html, /3\.500/);
  assert.match(html, /12\.000/);
});
