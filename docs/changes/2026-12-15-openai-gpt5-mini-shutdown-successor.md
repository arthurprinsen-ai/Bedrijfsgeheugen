# 2026-12-15 — gpt-5-mini is uitgezet: registry en code naar gpt-6.1-terra

Fingerprint: `powerhouse|ai-provider|openai-gpt-5-mini-shutdown-404|20261215-v1`.

**Wat er stuk was.** OpenAI heeft `gpt-5-mini` op 11 december 2026 uitgezet. Sinds 14 december 08:19 UTC gaf de Heartbeat `fout` voor `powerhouse-content-orchestrator`, `powerhouse-forecast-calibrator` en `powerhouse-predictive-engine` (HTTP 404, "model has been deprecated").

**Oorzaak.** Tien actieve OpenAI-rijen in `brain_ai_governance_registry` en zes codepaden (Netlify AI-helpers, document-extractor, i18n-fallback, blog-generator, regelgeving-updater, system map) wezen nog naar het oude model-id.

**Herstel.** Migratie `20261215100000_openai_gpt5_mini_shutdown_successor_v1` (de lock-regel volgt in een aparte reconciliation-PR na provider-readback, omdat de Required preflight het vooraf declareren van een nog niet toegepaste migratie weigert: `UNEXPECTED_PROTECTED_BASE`) zet alle OpenAI-rijen met `gpt-5-mini` op `gpt-6.1-terra` (door OpenAI aangewezen opvolger, zelfde provider en gegevenscategorieën). Code en tests volgen. Mira-vision gebruikt `reasoning.effort: low` omdat `minimal` voor het nieuwe model niet is vermeld.

**Kosten.** Opvolger: 1,00 / 5,00 per 1M input/output tokens tegen 0,25 / 2,00 voor gpt-5-mini. Controleer `brain_budget_usage` na de eerste natuurlijke runs.

**Nog niet bewezen.** Productie-readback van de registry, een groene natuurlijke run per onderdeel en een echte provider-respons met het nieuwe model. Tot die tijd blijft het incident OPEN.
