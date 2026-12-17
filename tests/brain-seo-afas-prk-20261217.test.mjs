import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const page = read('afas-koppeling.html');
const english = JSON.parse(read('config/bg-static-i18n-en.d/afas-prk-2026-12-17.json'));
const questions = [
  'Kun je AFAS koppelen aan het Personenregister Kinderopvang?',
  'Welke VOG is nodig voor inschrijving in het PRK?',
];

test('the AFAS page answers the childcare PRK intent with official sources', () => {
  assert.ok(page.includes('id="prk-koppeling"'));
  const links = new Set([...page.matchAll(/href="([^"]+)"/g)].map(match => match[1]));
  assert.ok(links.has('https://duo.nl/zakelijk/kinderopvang/personenregister-kinderopvang/koppelen.jsp'));
  assert.ok(links.has('https://ondernemersplein.overheid.nl/inschrijven-in-het-personenregister-kinderopvang'));
});

test('visible FAQ, structured data and English copy stay in step', () => {
  const faq = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(match => JSON.parse(match[1])['@graph'] || [])
    .find(node => node['@type'] === 'FAQPage').mainEntity;
  for (const name of questions) {
    const answer = faq.find(entry => entry.name === name)?.acceptedAnswer.text;
    assert.ok(answer, name);
    assert.ok(page.includes(`<div class="faq-item"><h3>${name}</h3><p>${answer}</p></div>`), name);
    assert.ok(english[name] && english[answer], name);
  }
});
