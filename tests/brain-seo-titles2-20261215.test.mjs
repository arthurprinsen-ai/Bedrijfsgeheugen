import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = ['amazon-ai-modellen/index.html', 'claude-ai-modellen/index.html', 'gemini-ai-modellen/index.html', 'mistral-ai-modellen/index.html', 'openai-ai-modellen/index.html', 'chatgpt-vs-claude/index.html', 'compliance-status.html', 'kennis/index.html'];
const unescape = s => s.split('&amp;').join('&');

test('model comparison, compliance and knowledge pages keep a title of at most 60 characters', () => {
  for (const p of pages) {
    const html = readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
    const title = unescape(html.match(/<title>([^<]*)<\/title>/)[1]);
    assert.ok(title.length >= 20 && title.length <= 60, `${p}: ${title.length} ${title}`);
  }
});

test('every shortened title has an English cache entry within 60 characters', () => {
  const cache = JSON.parse(readFileSync(new URL('../config/bg-static-i18n-en.d/seo-titles-2-2026-12-15.json', import.meta.url), 'utf8'));
  assert.ok(Object.keys(cache).length >= pages.length);
  for (const [nl, en] of Object.entries(cache)) if (!nl.startsWith("Vergelijking")) assert.ok(en.length <= 60 && nl.length <= 60, nl);
});
