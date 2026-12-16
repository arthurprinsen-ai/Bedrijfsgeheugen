# 2026-12-16 LinkedIn sales machine runs again

- Comment drafting moved to the approved OpenAI use case; it was still pinned to Anthropic and failed every run with HTTP 503.
- Only the public post context is sent to the model, no name, company, role or profile URL.
- A run without comments to write no longer depends on AI governance.
- Not changed: recipient authority, human approval and quality gates.
- The function was not declared in supabase/config.toml, so merges never deployed it. It is registered now with its existing verify_jwt=false.
