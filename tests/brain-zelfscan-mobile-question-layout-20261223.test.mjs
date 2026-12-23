import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('zelfscan.html', 'utf8');
const globalCss = fs.readFileSync('assets/stijl.css', 'utf8');

test('zelfscan question block is not squeezed by the global chat .vraag flex rule', () => {
  assert.match(globalCss, /\.vraag\{display:flex/, 'precondition: the global chat rule still exists');
  assert.match(html, /#s-vraag \.vraag\{display:block;margin-bottom:0\}/);
  assert.equal((html.match(/id="s-vraag"/g) || []).length, 1);
  assert.match(html, /<section class="stapje" id="s-vraag">[\s\S]*?<div class="vraag"><h2 id="vtekst">/);
});
