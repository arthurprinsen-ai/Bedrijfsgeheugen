import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('assets/rituals-belevenis.css', 'utf8');
const generator = readFileSync('tools/bouw-v18-chrome-alles.mjs', 'utf8');

test('moment pill is hidden while the consent banner is shown', () => {
  assert.match(css, /body:has\(#bgCookie\.bgShow\) \.rb-moment\{display:none!important\}/);
});

test('existing consent banner rules stay in place', () => {
  assert.match(css, /body:has\(#bgCookie\.bgShow\) \.bg-whatsapp-contact\{bottom:20px!important\}/);
});

test('stylesheet version is bumped so browsers fetch the new rule', () => {
  assert.match(generator, /rituals-belevenis\.css\?v=20261229a/);
  assert.doesNotMatch(generator, /rituals-belevenis\.css\?v=20261227a/);
});
