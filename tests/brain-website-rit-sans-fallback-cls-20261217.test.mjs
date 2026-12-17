import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LETTERTYPEN } from '../tools/site-shell/lettertype-terugval.mjs';

test('body font stack reaches the size-matched fallbacks before the system font', async () => {
  const css = await readFile(new URL('../assets/rituals-belevenis.css', import.meta.url), 'utf8');
  const stack = css.match(/--rit-sans:([^;]+);/)[1].split(',').map(s => s.trim().replace(/"/g, ''));
  const system = stack.indexOf('system-ui');
  assert.ok('Instrument Sans' in LETTERTYPEN);
  for (const family of ['Instrument Sans Fallback', 'Instrument Sans Fallback Roboto']) {
    const at = stack.indexOf(family);
    assert.ok(at > -1 && at < system, `${family} must precede system-ui`);
  }
});

test('changed stylesheet gets a new cache version', async () => {
  const build = await readFile(new URL('../tools/bouw-v18-chrome-alles.mjs', import.meta.url), 'utf8');
  const version = build.match(/rituals-belevenis\.css\?v=(\d{8})/)[1];
  assert.ok(Number(version) >= 20261217);
});
