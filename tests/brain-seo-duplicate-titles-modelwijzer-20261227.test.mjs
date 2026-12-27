import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const slugs = ['ac', 'be', 'bo'].map((s) => `ai-koppelen-aan-je-boekhouding-zo-houd-je-controle-over-gegevens-en-${s}`);
const titleOf = (slug) => fs.readFileSync(`blog/${slug}/index.html`, 'utf8').match(/<title>([^<]*)<\/title>/)[1];

test('the three accounting blog posts have distinct, complete titles', () => {
  const titles = slugs.map(titleOf);
  assert.equal(new Set(titles).size, 3);
  for (const t of titles) assert.ok(t.length <= 65 && !t.endsWith('controle over'), t);
});

test('English cache covers every new title and its comparison heading', () => {
  const cache = JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/seo-blog-titles-20261227.json', 'utf8'));
  for (const t of slugs.map(titleOf)) {
    assert.ok(cache[t], t);
    assert.ok(cache[`Vergelijking tussen de huidige situatie en de situatie met ai koppelen aan je boekhouding: ${t.split(': ')[1]}`], t);
  }
});

test('the model guide has no raw template href that a crawler reads as a broken link', () => {
  const html = fs.readFileSync('ai-modelwijzer.html', 'utf8');
  assert.ok(!html.includes('href="${'));
  assert.equal(html.split('data-ext="${m.source}"').length - 1, 3);
  assert.ok(html.includes("u.protocol==='https:'"));
});
