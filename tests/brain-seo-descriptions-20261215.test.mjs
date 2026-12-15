import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = ['afsluiten', 'ai-adoptie', 'ai-ecosysteem', 'bedrijfsprocessen-automatiseren', 'brochure', 'cijfers-bedrijfsoverdracht', 'gebruiksvoorwaarden', 'index', 'klantportaal-demo', 'systeemstatus', 'systemen-koppelen'];
const unescape = s => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"');

test('landing pages keep a meta description between 70 and 160 characters', () => {
  for (const p of pages) {
    const html = readFileSync(new URL(`../${p}.html`, import.meta.url), 'utf8');
    const d = unescape(html.match(/<meta name="description" content="([^"]*)"/)[1]);
    assert.ok(d.length >= 70 && d.length <= 160, `${p}: ${d.length}`);
  }
});

test('every rewritten description has an English cache entry within 160 characters', () => {
  const cache = JSON.parse(readFileSync(new URL('../config/bg-static-i18n-en.d/seo-descriptions-2026-12-15.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(cache).length, pages.length);
  for (const [nl, en] of Object.entries(cache)) assert.ok(en.length <= 160 && nl.length <= 160, nl);
});
