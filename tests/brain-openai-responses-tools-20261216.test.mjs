import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toChatShape, toResponsesRequest } from '../supabase/functions/_shared/openai-responses-tools.mjs';

const chat = {
  model: 'gpt-6.1-terra', max_completion_tokens: 2400,
  messages: [{ role: 'system', content: 's' }, { role: 'user', content: 'u' }],
  tools: [{ type: 'function', function: { name: 'profiel', description: 'd', parameters: { type: 'object' } } }],
  tool_choice: { type: 'function', function: { name: 'profiel' } },
  parallel_tool_calls: false,
};

test('chat-shaped tool request maps to the Responses API contract', () => {
  const request = toResponsesRequest(chat);
  assert.equal(request.input, chat.messages);
  assert.equal(request.max_output_tokens, 2400);
  assert.equal(request.store, false);
  assert.deepEqual(request.tool_choice, { type: 'function', name: 'profiel' });
  assert.equal(request.tools[0].name, 'profiel');
  assert.ok(!('messages' in request) && !('max_completion_tokens' in request) && !('function' in request.tools[0]));
});

test('function calls, refusals, errors and cut-off answers keep the callers parsing contract', () => {
  const call = { type: 'function_call', name: 'profiel', arguments: '{"a":1}' };
  const ok = toChatShape({ status: 'completed', output: [{ type: 'reasoning' }, call] });
  assert.equal(ok.choices[0].message.tool_calls[0].function.arguments, '{"a":1}');
  assert.equal(toChatShape({ status: 'incomplete', output: [call] }).choices[0].message.tool_calls.length, 0);
  const refused = toChatShape({ output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }] });
  assert.equal(refused.choices[0].message.refusal, 'no');
  assert.equal(toChatShape({ error: { message: 'bad' } }).error.message, 'bad');
});

test('every OpenAI function-tool caller in supabase uses the Responses API', () => {
  for (const name of ['bg-bedrijfsprofiel', 'bg-bedrijfsnieuws', 'bg-kansenradar', 'bg-experimentcyclus']) {
    const source = readFileSync(new URL(`../supabase/functions/${name}/index.ts`, import.meta.url), 'utf8');
    assert.ok(source.includes('api.openai.com/v1/responses'), name);
    assert.ok(source.includes('toResponsesRequest(') && source.includes('toChatShape('), name);
  }
});
