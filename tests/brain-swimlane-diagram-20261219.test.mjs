import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const pages = JSON.parse(fs.readFileSync('site/inhoudspaginas.json', 'utf8'));
const page = pages.find((p) => p.pad === '/swimlane-diagram');

test('the swimlane page exists once with keyword, title and shell exemption', () => {
  assert.ok(page);
  assert.equal(pages.filter((p) => p.pad === '/swimlane-diagram').length, 1);
  const kw = fs.readFileSync('tools/zoekwoorden.mjs', 'utf8');
  assert.match(kw, /"\/swimlane-diagram": "swimlane diagram"/);
  assert.match(kw, /"\/swimlane-diagram": "Swimlane diagram maken/);
  assert.match(fs.readFileSync('tools/uniforme-schil.mjs', 'utf8'), /'swimlane-diagram\.html'/);
});

test('the procesboek page links to it', () => {
  const pb = pages.find((p) => p.pad === '/procesboek-voorbeeld');
  assert.equal(pb.cta2.href, '/swimlane-diagram');
});

test('every Dutch string has an English line', () => {
  const en = JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/swimlane-diagram-2026-12-19.json', 'utf8'));
  const pb = pages.find((p) => p.pad === '/procesboek-voorbeeld');
  const strings = [page.titel, page.omschrijving, page.kicker, page.h1, page.intro, page.slot,
    page.cta.tekst, page.cta2.tekst, pb.cta2.tekst, ...page.blokken.flatMap((b) => [b.kop, b.tekst])];
  for (const s of strings) assert.ok(en[s] || fs.readFileSync('config/bg-static-i18n-en.json', 'utf8').includes(JSON.stringify(s)) || /^SWIMLANE/.test(s), `missing English: ${s.slice(0, 50)}`);
});
