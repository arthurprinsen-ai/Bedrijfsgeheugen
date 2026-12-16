// Function calling for gpt-6.x must use /v1/responses: chat completions rejects tools with reasoning.
// These two helpers keep the callers' chat-shaped request and parsing contract unchanged.
export function toResponsesRequest(chat) {
  const request = {
    model: chat.model,
    store: false, // company data is not retained at the provider (chat completions default)
    input: chat.messages,
    max_output_tokens: chat.max_completion_tokens,
    reasoning: { effort: 'low' },
    tools: chat.tools.map(({ function: fn }) => ({
      type: 'function', name: fn.name, description: fn.description, parameters: fn.parameters, strict: false,
    })),
    tool_choice: { type: 'function', name: chat.tool_choice.function.name },
    parallel_tool_calls: chat.parallel_tool_calls,
  };
  return request;
}

export function toChatShape(body) {
  if (!Array.isArray(body?.output)) return body || {};
  const tool_calls = body.output
    .filter((item) => item?.type === 'function_call')
    .map((item) => ({ type: 'function', function: { name: item.name, arguments: item.arguments } }));
  const refusal = body.output
    .flatMap((item) => item?.content || [])
    .find((part) => part?.type === 'refusal')?.refusal;
  // A cut-off answer must never be parsed as a complete tool result.
  const message = { tool_calls: body.status === 'incomplete' ? [] : tool_calls, ...(refusal ? { refusal } : {}) };
  return { ...body, choices: [{ message }] };
}
