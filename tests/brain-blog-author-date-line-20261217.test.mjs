import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/rituals-belevenis.css', import.meta.url), 'utf8');

test('the author date sits on its own line in fallback and web font', () => {
  assert.match(css, /\.bg-order-author time\s*\{\s*display:\s*block/);
});
