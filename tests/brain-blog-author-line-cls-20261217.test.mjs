import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LETTERTYPEN } from '../tools/site-shell/lettertype-terugval.mjs';

const css = readFileSync(new URL('../assets/rituals-belevenis.css', import.meta.url), 'utf8');
const sans = css.match(/--rit-sans:([^;}]*)/)[1];

test('the body font stack has the metric-matched fallbacks before system-ui', () => {
  assert.ok(LETTERTYPEN['Instrument Sans']);
  for (const name of ['Instrument Sans Fallback', 'Instrument Sans Fallback Roboto']) {
    const at = sans.indexOf(`"${name}"`);
    assert.ok(at > -1 && at < sans.indexOf('system-ui'), name);
  }
});

test('the author date sits on its own line in both fonts', () => {
  assert.match(css, /\.bg-order-author time\s*\{\s*display:\s*block/);
});
