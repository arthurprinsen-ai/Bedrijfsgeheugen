import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withNextStep, BLOCK, MARKER } from '../tools/site-shell/apply-blog-next-step.mjs';

const page = '<html><head></head><body><main><article class="artikel">\n<p class="lead">Intro</p>\n<h2>Een</h2>\n</article></main></body></html>';

test('next step sits after the intro and before the first section heading', () => {
  const out = withNextStep(page);
  assert.ok(out.indexOf('Intro') < out.indexOf(MARKER));
  assert.ok(out.indexOf(`<aside class="bg-next" ${MARKER}`) < out.indexOf('<h2>Een</h2>'));
  assert.match(out, /href="\/frisse-blik"/);
  assert.match(out, /href="\/zelfscan"/);
});

test('applying twice adds one block and other pages stay untouched', () => {
  const once = withNextStep(page);
  assert.equal(withNextStep(once), once);
  const other = '<html><head></head><body><article class="exp"><h2>x</h2></article></body></html>';
  assert.equal(withNextStep(other), other);
});

test('the build adds the block before English pages are generated', () => {
  const build = readFileSync('tools/ci/netlify-build-entry.mjs', 'utf8');
  assert.ok(build.indexOf("'blog-next-step'") > 0);
  assert.ok(build.indexOf("'blog-next-step'") < build.indexOf("'localized-routes'"));
});

test('every visible sentence in the block has an English translation', () => {
  const cache = JSON.parse(readFileSync('config/bg-static-i18n-en.d/blog-next-step-20261217.json', 'utf8'));
  const texts = BLOCK.split(/<[^>]+>/).map(s => s.trim()).filter(Boolean);
  for (const text of texts) assert.ok(cache[text], text);
});
