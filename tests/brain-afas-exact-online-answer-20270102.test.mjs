import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('blog/afas-exact-koppelen/index.html', 'utf8');
const cache = JSON.parse(readFileSync('config/bg-static-i18n-en.d/2027-01-02-afas-exact-online-answer.json', 'utf8'));
const article = /<article class="artikel">([\s\S]*?)<\/article>/.exec(html)[1];

test('the title names the observed query and the first section answers it', () => {
  assert.match(/<title>([^<]*)<\/title>/.exec(html)[1], /^AFAS Exact Online koppeling/);
  const firstHeading = article.indexOf('<h2>');
  assert.ok(article.slice(firstHeading).startsWith('<h2>Kunt u AFAS en Exact Online aan elkaar koppelen?</h2>'));
  assert.match(article.slice(firstHeading), /^<h2>[^<]*<\/h2>\s*<p>Ja\./);
});

test('the promised costs match the AFAS owner page and both owner pages are linked', () => {
  const owner = readFileSync('afas-koppeling.html', 'utf8');
  for (const amount of ['3.500', '6.000', '12.000']) {
    assert.ok(article.includes(`€ ${amount}`), amount);
    assert.ok(owner.includes(amount), `owner page ${amount}`);
  }
  assert.ok(article.includes('href="/afas-koppeling"'));
  assert.ok(article.includes('href="/exact-online-koppeling"'));
});

test('the time-tracking answer is article text, not part of the call-to-action card', () => {
  assert.ok(article.indexOf('<h2>Urenregistratie koppelen') < article.indexOf('<div class="cta-blok">'));
});

test('description, share description and structured data say the same', () => {
  const description = /<meta name="description" content="([^"]*)">/.exec(html)[1];
  assert.ok(description.length <= 160);
  assert.ok(html.includes(`<meta property="og:description" content="${description}">`));
  assert.ok(html.includes(`"description": "${description}"`));
});

test('the changed article carries its real modification date', () => {
  // The build reads article:modified_time; without it the old publication date is shown.
  assert.ok(html.includes('<meta property="article:modified_time" content="2027-01-02">'));
  assert.ok(cache['Inhoudelijk bijgewerkt 2027-01-02']);
  // Two build steps replace the head; both must keep the dates.
  for (const generator of ['tools/bouw-v18-chrome-alles.mjs', 'tools/site-shell/apply-shell.mjs']) {
    assert.match(readFileSync(generator, 'utf8'), /article:\(\?:published\|modified\)_time/, generator);
  }
});

test('text that the glossary splits around a term has its own English line', () => {
  // The build inserts an explanation after the first "Exact Online" and cuts the sentence there.
  const [before, after] = ['Ja. AFAS Profit en Exact Online', 'hebben allebei een koppelvlak,'];
  assert.ok(Object.keys(cache).some((key) => key === before));
  assert.ok(Object.keys(cache).some((key) => key.startsWith(after)));
});

test('every new Dutch string is on the page and has an English line', () => {
  for (const [dutch, english] of Object.entries(cache)) {
    if (dutch.startsWith('Inhoudelijk bijgewerkt')) continue; // printed by the build
    assert.ok(html.includes(dutch), dutch);
    assert.ok(english && english !== dutch);
  }
});
