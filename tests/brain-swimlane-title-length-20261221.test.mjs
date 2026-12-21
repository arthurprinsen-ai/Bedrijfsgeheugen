import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const pages = JSON.parse(fs.readFileSync('site/inhoudspaginas.json', 'utf8'));
const page = pages.find((p) => p.pad === '/swimlane-diagram');
const en = JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/swimlane-diagram-2026-12-19.json', 'utf8'));

test('swimlane title is at most 60 characters in Dutch and English and keeps the keyword', () => {
  assert.ok(page.titel.length <= 60, page.titel);
  assert.match(page.titel, /^Swimlane diagram maken/);
  assert.ok(fs.readFileSync('tools/zoekwoorden.mjs', 'utf8').includes(`"/swimlane-diagram": "${page.titel}"`));
  assert.ok(en[page.titel] && en[page.titel].length <= 60, en[page.titel]);
});
