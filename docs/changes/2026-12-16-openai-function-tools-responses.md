# 2026-12-16 AI function tools move to the Responses API

`bg-kansenradar`, `bg-bedrijfsnieuws`, `bg-experimentcyclus` and `bg-bedrijfsprofiel` call `/v1/responses` through `_shared/openai-responses-tools.mjs` (`store: false`, cut-off answers are never parsed). `bg-experimentcyclus` is now declared in `config.toml` so merges deploy it; `verify_jwt` is unchanged.

Not proven until a production run returns evidence without `OPENAI_400`.
