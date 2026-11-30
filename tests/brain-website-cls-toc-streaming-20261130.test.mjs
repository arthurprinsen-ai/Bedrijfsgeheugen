import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { opDezePagina, volgendeStap } from '../tools/v18-verrijking.mjs';

// A long page is painted while it is still being parsed. A selector that depends
// on a later sibling (`:has(>section)`) starts matching after first paint, so the
// table of contents jumped from a floated sidebar to a full-width bar (CLS 0.12).
const chrome = readFileSync(new URL('../tools/bouw-v18-chrome.mjs', import.meta.url), 'utf8');

test('table of contents layout does not depend on content parsed after it', () => {
  assert.doesNotMatch(chrome, /:has\([^)]*\)>\.bgx-opdezepagina/);
  assert.ok(chrome.includes('.inhoud-body>.wrap>.bgx-opdezepagina{float:none;position:static;'));
});

test('the table of contents is only emitted ahead of a direct section, so the rule keeps its scope', () => {
  assert.match(chrome, /VRAAGBALK \+ opDezePagina\(koppen\)[\s\S]{0,120}volgendeStap\(isBlog\)/);
  assert.match(volgendeStap(true).trim(), /^<section\b/);
  assert.match(opDezePagina([{ id: 'a', tekst: 'A' }, { id: 'b', tekst: 'B' }, { id: 'c', tekst: 'C' }]), /^<nav class="bgx-opdezepagina"/);
});
