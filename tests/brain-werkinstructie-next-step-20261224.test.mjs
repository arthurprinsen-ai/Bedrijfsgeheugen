import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('blog/werkinstructie-voorbeeld/index.html', 'utf8');
const cache = JSON.parse(readFileSync('config/bg-static-i18n-en.d/werkinstructie-next-step-2026-12-24.json', 'utf8'));

test('the work instruction guide shows one next step to the free Frisse Blik right after the short answer', () => {
  const short = html.indexOf('<strong>Kort antwoord:</strong>');
  const next = html.indexOf('class="bg-werkinstructie-next"');
  assert.ok(short > 0 && next > short);
  assert.ok(next - short < 900);
  assert.equal(html.match(/bg-werkinstructie-next/g).length, 1);
  assert.match(html, /<a href="\/frisse-blik">gratis Frisse Blik van 30 minuten<\/a>/);
});

test('the article body and the sitewide primary CTA stay unchanged', () => {
  assert.match(html, /<h2>Werkinstructie maken in vijf stappen/);
  assert.match(html, /<a class="bgkop-cta" href="\/frisse-blik">Plan een Frisse blik/);
});

test('every new Dutch string has an English translation', () => {
  assert.equal(Object.keys(cache).length, 2);
  for (const [k, v] of Object.entries(cache)) {
    assert.ok(html.includes(k));
    assert.ok(v && v !== k);
  }
});
