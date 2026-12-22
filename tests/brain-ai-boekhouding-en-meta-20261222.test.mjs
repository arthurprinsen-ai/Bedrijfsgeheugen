import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const en = JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/powerhouse-blog-2026-12-17.json', 'utf8'));
const nlTitle = 'AI koppelen aan je boekhouding: zo houd je controle over';
const nlDesc = Object.keys(en).find((k) => k.startsWith('AI koppelen aan je boekhouding? Volg een praktisch stappenplan'));

test('English title and description of the accounting-AI article stay within search limits', () => {
  assert.ok(en[nlTitle] && en[nlTitle].length <= 60, en[nlTitle]);
  assert.ok(en[nlDesc] && en[nlDesc].length <= 160 && en[nlDesc].length >= 70, en[nlDesc]);
  assert.match(en[nlTitle], /AI/);
  assert.match(en[nlTitle], /accounting/);
});
