import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (f) => readFileSync(f, 'utf8');
const redirects = read('_redirects').split('\n');
const merged = redirects
  .map((line) => line.match(/^\/blog\/([a-z0-9-]*twinfield[a-z0-9-]*)\s+\/blog\/([a-z0-9-]+)\/\s+301!$/))
  .filter(Boolean);

test('merged Twinfield articles redirect to an existing article and are no longer listed', () => {
  assert.ok(merged.length >= 5);
  const listings = ['blog/index.html', 'blog/rss.xml', 'sitemap.xml'].map(read);
  for (const [, from, to] of merged) {
    assert.ok(!existsSync(`blog/${from}/index.html`), `${from} is back and would be shadowed by its redirect`);
    assert.ok(existsSync(`blog/${to}/index.html`), `${to} must exist`);
    for (const text of listings) assert.ok(!text.includes(`/blog/${from}/`), from);
    assert.ok(redirects.some((l) => l.startsWith(`/en/blog/${from} `) && l.includes(`/en/blog/${to}/`)), `EN redirect for ${from}`);
  }
});

test('the hero video is deferred behind a poster by the page generator', () => {
  const source = read('tools/bouw-v18-chrome-alles.mjs');
  assert.ok(source.includes('bg-defer-hero-video'));
  assert.ok(existsSync('assets/hero-shanghai-v2-poster.webp'));
});
