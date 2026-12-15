import test from 'node:test';
import assert from 'node:assert/strict';
import { metLettertypeTerugval, INSTRUMENT_SANS_PRELOAD } from '../tools/site-shell/lettertype-terugval.mjs';

const page = '<!doctype html><html><head><title>x</title><link rel="stylesheet" href="/assets/rituals-belevenis.css"></head><body></body></html>';

test('pages that load the self-hosted font stylesheet preload the body font from their own origin', () => {
  const html = metLettertypeTerugval(page);
  assert.ok(html.includes(INSTRUMENT_SANS_PRELOAD));
  assert.match(INSTRUMENT_SANS_PRELOAD, /href="\/assets\/fonts\/instrument-sans-latin-wght-normal\.woff2"/);
  assert.match(INSTRUMENT_SANS_PRELOAD, /crossorigin/);
});

test('the preload is added once and not to pages without the stylesheet', () => {
  const once = metLettertypeTerugval(metLettertypeTerugval(page));
  assert.equal(once.split(INSTRUMENT_SANS_PRELOAD).length - 1, 1);
  assert.ok(!metLettertypeTerugval('<html><head></head></html>').includes(INSTRUMENT_SANS_PRELOAD));
});
