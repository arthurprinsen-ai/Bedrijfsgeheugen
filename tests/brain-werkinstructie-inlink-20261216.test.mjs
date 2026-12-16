import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../blog/kennis-borgen-in-je-bedrijf/index.html', import.meta.url), 'utf8');
const cache = JSON.parse(readFileSync(new URL('../config/bg-static-i18n-en.d/werkinstructie-inlink-2026-12-16.json', import.meta.url), 'utf8'));
test('knowledge blog links to the work instruction guide with descriptive anchor text', () => {
  assert.match(page, /<a href="\/blog\/werkinstructie-voorbeeld\/">werkinstructies<\/a>/);
});
test('every split text node of the linked sentence has an English translation', () => {
  assert.equal(Object.keys(cache).length, 3);
  for (const v of Object.values(cache)) assert.ok(v.length > 0);
  assert.ok(cache['werkinstructies']);
});
