import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const pages = JSON.parse(fs.readFileSync('site/inhoudspaginas.json', 'utf8'));
const page = pages.find((p) => p.pad === '/draaiboek-voorbeeld');

test('the draaiboek page exists once with keyword, title and shell exemption', () => {
  assert.ok(page);
  assert.equal(pages.filter((p) => p.pad === '/draaiboek-voorbeeld').length, 1);
  const kw = fs.readFileSync('tools/zoekwoorden.mjs', 'utf8');
  assert.match(kw, /"\/draaiboek-voorbeeld": "draaiboek voorbeeld"/);
  assert.match(kw, /"\/draaiboek-voorbeeld": "Draaiboek voorbeeld en sjabloon/);
  assert.match(fs.readFileSync('tools/uniforme-schil.mjs', 'utf8'), /'draaiboek-voorbeeld\.html'/);
});

test('the swimlane page links to it and it links back to the procesboek page', () => {
  assert.equal(pages.find((p) => p.pad === '/swimlane-diagram').cta2.href, '/draaiboek-voorbeeld');
  assert.equal(page.cta2.href, '/procesboek-voorbeeld');
});

test('every Dutch string has an English line', () => {
  const en = JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/draaiboek-voorbeeld-2026-12-19.json', 'utf8'));
  const strings = [page.titel, page.omschrijving, page.kicker, page.h1, page.intro, page.slot,
    page.cta.tekst, page.cta2.tekst, ...page.blokken.flatMap((b) => [b.kop, b.tekst])];
  for (const s of strings) assert.ok(en[s], `missing English: ${s.slice(0, 50)}`);
});
