import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('every money page in the SEO order map is listed in llms.txt', () => {
  const map = JSON.parse(read('../site/seo-order-map.json'));
  const llms = read('../llms.txt');
  const missing = map.pages
    .filter((page) => page.role === 'money')
    .map((page) => page.route.replace(/\/$/, ''))
    .filter((route) => !llms.includes(route));
  assert.deepEqual(missing, []);
});

test('llms.txt keeps its no-guarantee statement about AI citation', () => {
  assert.match(read('../llms.txt'), /garanderen geen opname, bronvermelding of aanbeveling/);
});
