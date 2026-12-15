import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const sectors = readdirSync(new URL('..', import.meta.url)).filter(f => /-software-koppelen\.html$/.test(f));

test('sector landing pages have a unique H1 that names the sector', () => {
  assert.ok(sectors.length >= 9);
  const seen = new Set();
  for (const f of sectors) {
    const h1 = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').match(/<h1>([\s\S]*?)<\/h1>/)[1].split('<span')[0] + 'samenwerken';
    assert.match(h1, /: laat je bestaande software/, f);
    assert.ok(!seen.has(h1), `duplicate H1 ${h1}`);
    seen.add(h1);
  }
});

test('English language-switch targets without an English page redirect instead of 404', () => {
  const toml = readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');
  for (const slug of ['amazon-ai-modellen', 'chatgpt-vs-claude', 'chatgpt-vs-gemini', 'claude-ai-modellen', 'claude-vs-gemini', 'gemini-ai-modellen', 'mistral-ai-modellen', 'openai-ai-modellen']) {
    assert.match(toml, new RegExp(`from = "/en/${slug}"\\s+to = "/${slug}/"\\s+status = 302\\s+force = false`), slug);
  }
});
