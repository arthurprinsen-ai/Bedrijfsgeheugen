# 2026-12-15 — RECONCILIATION — migratie-lock na provider-readback (gpt-5-mini opvolger)

- **Fingerprint:** `powerhouse|ai-provider|openai-gpt-5-mini-shutdown-404|20261215-v1`
- **Signal:** PR #6435 (squash a861732a) is gemerged; de lock-regel mocht niet in dezelfde PR (UNEXPECTED_PROTECTED_BASE).
- **Provider-readback:** `supabase_migrations.schema_migrations` bevat `20261215100000 openai_gpt5_mini_shutdown_successor_v1`; `brain_ai_governance_registry` toont 10 OpenAI-rijen op `gpt-6.1-terra` en 0 op `gpt-5-mini`.
- **Final fix:** lock-regel toegevoegd; regressietest eist nu de aanwezigheid ervan.
- **Verification boundary:** registry en migratie in productie bewezen; een groene natuurlijke run per onderdeel en de kosten in `brain_budget_usage` zijn nog EVIDENCE_DUE.
- **Rollback/last-known-good:** revert van deze PR haalt alleen de lock-regel weg.
