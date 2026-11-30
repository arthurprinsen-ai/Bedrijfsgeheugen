import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const pages = readdirSync(root).filter((name) => name.endsWith('-software-koppelen.html'));
const english = JSON.parse(readFileSync(new URL('../config/bg-static-i18n-en.json', import.meta.url), 'utf8'));

test('sector page descriptions fit the search result range and stay translated', () => {
  assert.ok(pages.length >= 9);
  for (const page of pages) {
    const html = readFileSync(new URL(page, root), 'utf8');
    const value = html.match(/<meta name="description" content="([^"]*)"/)?.[1].replaceAll('&amp;', '&');
    assert.ok(value && value.length >= 110 && value.length <= 165, `${page}: ${value?.length}`);
    if (value.startsWith('Koppel software voor ')) {
      assert.ok(JSON.stringify(english).includes(`${JSON.stringify(value)}:`), `${page}: missing English`);
    }
  }
});
