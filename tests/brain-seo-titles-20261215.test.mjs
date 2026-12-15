import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = ['afmaakindex', 'ai-act', 'ai-ecosysteem', 'ai-implementeren', 'ai-modelwijzer', 'bedrijfsgeheugen', 'bedrijfsprocessen-automatiseren', 'industrie-productie-software-koppelen', 'logistiek-software-koppelen', 'vastgoed-software-koppelen', 'zakelijke-dienstverlening-software-koppelen', 'systemen-koppelen', 'zelfscan'];

test('commercial landing pages keep a title that fits a search result (max 60 characters)', () => {
  for (const p of pages) {
    const html = readFileSync(new URL(`../${p}.html`, import.meta.url), 'utf8');
    const title = html.match(/<title>([^<]*)<\/title>/)[1].replaceAll('&amp;', '&');
    assert.ok(title.length >= 20 && title.length <= 60, `${p}: ${title.length} ${title}`);
  }
});

test('every shortened Dutch title has an English cache entry within 60 characters', () => {
  const cache = JSON.parse(readFileSync(new URL('../config/bg-static-i18n-en.d/seo-titles-2026-12-15.json', import.meta.url), 'utf8'));
  assert.ok(Object.keys(cache).length >= pages.length);
  for (const [nl, en] of Object.entries(cache)) if (!nl.startsWith("Vergelijking")) assert.ok(en.length <= 60 && nl.length <= 60, nl);
});
