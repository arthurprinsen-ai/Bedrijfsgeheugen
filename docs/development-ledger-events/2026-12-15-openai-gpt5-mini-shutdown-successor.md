# 2026-12-15 — RECOVERY — OpenAI gpt-5-mini uitgezet, registry en code naar gpt-6.1-terra

- **Fingerprint:** `powerhouse|ai-provider|openai-gpt-5-mini-shutdown-404|20261215-v1`
- **Signal:** Heartbeat `bg_gezondheid` toont sinds 2026-12-14 08:19 UTC `fout` voor powerhouse-content-orchestrator, powerhouse-forecast-calibrator en powerhouse-predictive-engine (HTTP 404, model deprecated).
- **Impact:** geen nieuwe AI-gegenereerde content, forecastkalibratie of predictieve runs; dagelijkse publicatie-uitkomsten blijven daardoor open.
- **Root cause:** OpenAI zette gpt-5-mini op 2026-12-11 uit; tien actieve OpenAI-rijen in `brain_ai_governance_registry` en zes codepaden wezen er nog naar.
- **Final fix:** migratie `20261215100000_openai_gpt5_mini_shutdown_successor_v1` (lock-regel volgt apart na provider-readback), code en testliteralen naar `gpt-6.1-terra`, Mira-vision reasoning effort `low` in plaats van `minimal`.
- **Owner:** originele ONE BRAIN provider-governance eigenaar.
- **Regression gate:** `tests/brain-openai-gpt5-mini-shutdown-successor-20261215.test.mjs` (via `tests/brain-*.test.mjs`).
- **Verification boundary:** repository candidate. Productie-readback van de registry en een groene natuurlijke run per onderdeel ontbreken nog; EVIDENCE_DUE. Kosten van de opvolger (1,00 / 5,00 per 1M tokens, was 0,25 / 2,00) nog te meten in `brain_budget_usage`.
- **Rollback/last-known-good:** geen terugweg naar gpt-5-mini (uitgezet door de provider); revert van de PR laat de registry op het oude id.
