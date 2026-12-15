import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('zelfscan declares an explicit indexable robots meta', () => {
  assert.match(read('zelfscan.html'), /<meta name="robots" content="index, follow, max-image-preview:large">/);
});

test('prijzen declares an og:image for social and AI previews', () => {
  assert.match(read('prijzen.html'), /<meta property="og:image" content="https:\/\/www\.bedrijfsgeheugen\.nl\/assets\/merk\/banner-li-bedrijf\.jpg">/);
});
