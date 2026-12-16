import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const cache = JSON.parse(read('config/bg-static-i18n-en.d/seo-titles-and-work-instruction-2026-12-16.json'));
const guide = read('blog/werkinstructie-voorbeeld/index.html');

// Titles that are generated at build time are asserted on their source files.
const sourceTitles = [
  ['tools/zoekwoorden.mjs', 'Data-soevereiniteit: ChatGPT en je data | Bedrijfsgeheugen'],
  ['tools/zoekwoorden.mjs', 'De Kloof No. 04: AI in het mkb | Bedrijfsgeheugen'],
  ['site/inhoudspaginas.json', 'De Kloof No. 04: AI in het mkb | Bedrijfsgeheugen'],
  ['tools/v18-views-lijst.mjs', 'Over ons: waarom wij bestaan | Bedrijfsgeheugen'],
  ['tools/v18-views-lijst.mjs', 'Beginnen op het niveau van je vraag | Bedrijfsgeheugen'],
  ['blog/publiceren-voor-de-circular-plastics-nl-kans-beslis-alleen-als-kanaalg/index.html', 'Circular Plastics NL gesloten: wat nu? | Bedrijfsgeheugen']
];
const englishLocaleTitles = [
  'AI Model Comparison & Selector | Bedrijfsgeheugen',
  'Sovereign AI & Data Sovereignty | Bedrijfsgeheugen',
  'Operational Due Diligence: Knowledge Risk | Bedrijfsgeheugen'
];

test('the last eight long titles are at most 60 characters in their source', () => {
  for (const [file, title] of sourceTitles) {
    assert.ok(title.length <= 60, title);
    assert.ok(read(file).includes(title), `${file}: ${title}`);
    assert.ok(cache[title] && cache[title].length <= 60, `English title for ${title}`);
  }
  const map = read('site/seo-locale-revenue-map.json');
  for (const title of englishLocaleTitles) {
    assert.ok(title.length <= 60, title);
    assert.ok(map.includes(title), title);
  }
});

test('the work instruction guide answers the search questions with matching structured data', () => {
  const graph = JSON.parse(guide.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const faq = graph.find(node => node['@type'] === 'FAQPage').mainEntity;
  for (const item of faq) assert.ok(guide.includes(`<h3>${item.name}</h3>`), `visible question: ${item.name}`);
  for (const name of ['Hoe maak je een werkinstructie?', 'Wat is een voorbeeld van een procesbeschrijving?']) {
    const item = faq.find(entry => entry.name === name);
    assert.ok(item && guide.includes(`<p>${item.acceptedAnswer.text}</p>`), name);
  }
  assert.ok(guide.includes('<strong>Kort antwoord:</strong>'));
  assert.ok(guide.includes('href="/bedrijfsprocessen-automatiseren"'));
  assert.ok(read('llms.txt').split(/\s+/).some(token => token === 'https://www.bedrijfsgeheugen.nl/blog/werkinstructie-voorbeeld/'));
});
