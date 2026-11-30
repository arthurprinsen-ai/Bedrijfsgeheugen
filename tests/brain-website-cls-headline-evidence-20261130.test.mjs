import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectHeadlineFontEvidence } from '../tools/site-shell/headline-font-evidence.mjs';

test('headline evidence reports both renders and never throws', async () => {
  const closed = [];
  const context = {
    newPage: async () => ({
      route: async () => {},
      goto: async () => { throw new TypeError('offline'); },
      close: async () => { closed.push(true); },
    }),
  };
  const result = await collectHeadlineFontEvidence(context, 'https://example.invalid/');
  assert.deepEqual(result, { webfont: { error: 'TypeError' }, fallback: { error: 'TypeError' } });
  assert.equal(closed.length, 2);
});

test('the visibility check logs the evidence without changing the failure rule', () => {
  const source = readFileSync(new URL('../tools/site-shell/standalone-visibility-check.mjs', import.meta.url), 'utf8');
  assert.match(source, /CLS_HEADLINE_FONT/);
  assert.match(source, /if \(state\.cls > 0\.1\) failures\.push/);
});
