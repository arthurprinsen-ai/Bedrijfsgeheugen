import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('HTML walkers leave dot directories such as the render cache alone', () => {
  for (const file of ['tools/site-shell/apply-i18n.mjs', 'tools/site-shell/apply-cms-runtime.mjs']) {
    assert.match(read(file), /name\.startsWith\('\.'\)/, file);
  }
});

test('renders cached before the walker fix are not reused', () => {
  assert.match(read('tools/site-shell/build-localized-routes.mjs'), /'bg-static-i18n-render-v2'/);
});
