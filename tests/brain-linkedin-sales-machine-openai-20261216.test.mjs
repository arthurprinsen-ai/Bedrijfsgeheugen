import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-linkedin-sales-machine/index.ts', 'utf8');
const generator = source.slice(source.indexOf('async function generateComment('), source.indexOf('Deno.serve('));

test('comment drafting uses the approved OpenAI use case', () => {
  assert.doesNotMatch(source, /anthropic/i);
  assert.match(source, /gov\.provider!=='OpenAI'/);
  assert.match(generator, /api\.openai\.com\/v1\/responses/);
  assert.match(generator, /store:false/);
});

test('no person or company data reaches the model', () => {
  assert.doesNotMatch(generator, /person_name|company_name|action\.role|source_url/);
});

test('a run without comments to write does not depend on AI governance', () => {
  assert.match(source, /if\(actions\?\.length\)\{\s*aiKey=await secret\(db,'OPENAI_API_KEY'\)/);
});
