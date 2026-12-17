import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const PAGES = [
  { slug: 'raci-matrix', keyword: 'raci matrix', tool: 'raci' },
  { slug: 'pdca-cyclus', keyword: 'pdca cyclus', tool: 'pdca' },
  { slug: 'ishikawa-diagram', keyword: 'ishikawa diagram', tool: 'ishikawa' },
];

const jsonLd = html => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .map(match => JSON.parse(match[1]))
  .flatMap(block => block['@graph'] || [block]);

for (const page of PAGES) {
  test(`${page.slug}: one owner, SEO basics and a fillable template`, () => {
    const route = `/blog/${page.slug}/`;
    const html = read(`blog/${page.slug}/index.html`);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];

    assert.ok(title.length <= 60, `title too long: ${title.length}`);
    assert.ok(description.length <= 160, `description too long: ${description.length}`);
    assert.equal(html.match(/<h1[\s>]/g).length, 1);
    assert.ok(html.includes(`rel="canonical" href="https://www.bedrijfsgeheugen.nl${route}"`));
    assert.ok(html.includes(`data-sjabloon="${page.tool}"`));
    // Template assets must sit inside <main>: the build rebuilds head and page tail from the shell.
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    assert.ok(main.includes('src="/assets/sjabloon.js"'));
    assert.ok(main.includes('href="/assets/sjabloon.css"'));

    const types = jsonLd(html).map(node => node['@type']);
    for (const type of ['BlogPosting', 'FAQPage', 'BreadcrumbList']) assert.ok(types.includes(type), type);

    assert.ok(read('tools/zoekwoorden.mjs').includes(`"${route}": "${page.keyword}"`));
    assert.ok(read('.github/scripts/seocontrole.py').includes(`'${page.keyword}': '${route}'`));
    assert.ok(read('blog/index.html').includes(`href="${route}"`));
    assert.ok(read('blog/werkinstructie-voorbeeld/index.html').includes(`href="${route}"`));
    assert.ok(read('llms.txt').split('\n').some(line => line.trim().endsWith(`bedrijfsgeheugen.nl${route}`)));
  });
}

test('templates keep input in the browser and guard the CSV export', () => {
  const script = read('assets/sjabloon.js');
  assert.doesNotMatch(script, /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
  assert.match(script, /\^\[=\+\\-@/);
  assert.match(script, /dataset\.gekoppeld/);
});

test('every visible template string has an English translation', () => {
  const cache = JSON.parse(read('config/bg-static-i18n-en.d/process-templates-2026-12-17.json'));
  for (const key of ['Invulbaar RACI-sjabloon', 'Invulbaar PDCA-sjabloon', 'Invulbaar Ishikawa-sjabloon']) {
    assert.ok(cache[key], key);
  }
});
