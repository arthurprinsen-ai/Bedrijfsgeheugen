import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const pages = JSON.parse(fs.readFileSync('site/inhoudspaginas.json', 'utf8'));
const page = pages.find((p) => p.pad === '/procesboek-voorbeeld');

test('the procesboek page exists with a keyword, title and one owner', () => {
  assert.ok(page);
  assert.equal(pages.filter((p) => p.pad === '/procesboek-voorbeeld').length, 1);
  const kw = fs.readFileSync('tools/zoekwoorden.mjs', 'utf8');
  assert.match(kw, /"\/procesboek-voorbeeld": "procesboek voorbeeld"/);
  assert.match(kw, /"\/procesboek-voorbeeld": "Procesboek voorbeeld en sjabloon/);
  assert.match(fs.readFileSync('tools/uniforme-schil.mjs', 'utf8'), /'procesboek-voorbeeld\.html'/);
});

test('the templates page links to it', () => {
  const templates = pages.find((p) => p.pad === '/templates');
  assert.equal(templates.cta2.href, '/procesboek-voorbeeld');
});

test('every Dutch string has an English line', () => {
  const en = JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/procesboek-voorbeeld-2026-12-19.json', 'utf8'));
  const templates = pages.find((p) => p.pad === '/templates');
  const strings = [page.titel, page.omschrijving, page.kicker, page.h1, page.intro, page.slot,
    page.cta.tekst, page.cta2.tekst, templates.cta2.tekst, ...page.blokken.flatMap((b) => [b.kop, b.tekst])];
  for (const s of strings) assert.ok(en[s], `missing English: ${s.slice(0, 50)}`);
});
