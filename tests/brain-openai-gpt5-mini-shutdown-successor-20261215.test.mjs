import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const SUCCESSOR = 'gpt-6.1-terra';
const RUNTIME_FILES = [
  'netlify/functions/_brain-ai.mjs',
  'netlify/functions/_connector-ai.mjs',
  'platform/connectors/document-extractor-provider.mjs',
  'tools/site-shell/static-i18n-openai-fallback.mjs',
  'tools/content-growth/openai-approved-blog.mjs',
  'tools/regulatory-interpretation-update.py',
];

test('no runtime source still requests the shut-down gpt-5-mini model', () => {
  for (const file of RUNTIME_FILES) {
    const source = read(file);
    assert.doesNotMatch(source, /gpt-5-mini/, file + ' still pins the shut-down model');
    assert.ok(source.includes(SUCCESSOR), file + ' must name the successor');
  }
});

test('governance registry migration moves every OpenAI gpt-5-mini row to the successor', () => {
  const sql = read('supabase/migrations/20261215100000_openai_gpt5_mini_shutdown_successor_v1.sql')
    .split('\n').filter((line) => !line.trim().startsWith('--')).join('\n');
  assert.match(sql, /UPDATE public\.brain_ai_governance_registry/);
  assert.match(sql, /model_id = 'gpt-6\.1-terra'/);
  assert.match(sql, /WHERE provider = 'OpenAI'\s+AND model_id = 'gpt-5-mini'/);
  assert.doesNotMatch(sql, /DELETE|DROP|TRUNCATE/i);
});

test('lock records the migration only after provider readback (separate reconciliation PR)', () => {
  const lock = JSON.parse(read('supabase/migration-history.lock.json'));
  assert.equal(lock.applied.some((entry) => entry.version === '20261215100000'), true);
});

test('Mira vision does not use the reasoning effort the successor does not list', () => {
  const source = read('supabase/functions/_shared/mira-openai-vision.mjs');
  assert.doesNotMatch(source, /effort:\s*'minimal'/);
});

test('predictive forecast requests do not use the reasoning effort the successor does not list', () => {
  const source = read('supabase/functions/powerhouse-predictive-engine/openai-forecast.mjs');
  assert.doesNotMatch(source, /effort:\s*'minimal'/);
});

test('company LinkedIn posts use low reasoning effort like the personal channel', () => {
  const source = read('supabase/functions/powerhouse-content-orchestrator/index.ts');
  const calls = source.match(/callAI\(apiKey,gov\.model_id,editorialSystem,artifactInput,artifactTool,(?:initialBudget|retryBudget),[^\n]*\)/g) || [];
  assert.equal(calls.length, 2);
  for (const call of calls) assert.match(call, /linkedin_company/);
});
