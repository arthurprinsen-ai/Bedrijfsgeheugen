import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-linkedin-sales-machine/index.ts', 'utf8');
const generator = source.slice(source.indexOf('async function generateComment('), source.indexOf('Deno.serve('));

test('comment drafting uses the approved OpenAI use case', () => {
  assert.doesNotMatch(source, /anthropic/i);
  assert.match(source, /gov\.provider!=='OpenAI'/);
  assert.match(generator, /\/v1\/responses',/);
  assert.match(generator, /store:false/);
});

test('no person or company data reaches the model', () => {
  assert.doesNotMatch(generator, /person_name|company_name|action\.role|source_url/);
});

test('a run without comments to write does not depend on AI governance', () => {
  assert.match(source, /if\(actions\?\.length\)\{\s*aiKey=await secret\(db,'OPENAI_API_KEY'\)/);
});

test('the function is registered for deployment with its existing auth mode', () => {
  const config = readFileSync('supabase/config.toml', 'utf8');
  assert.match(config, /\[functions\.powerhouse-linkedin-sales-machine\]\s*enabled = true\s*verify_jwt = false/);
});
