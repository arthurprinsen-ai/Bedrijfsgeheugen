# 2026-12-15 — lock-regel voor de gpt-5-mini-opvolgermigratie

Fingerprint: `powerhouse|ai-provider|openai-gpt-5-mini-shutdown-404|20261215-v1`.

**Wat dit is.** Vervolg op PR #6435 (squash `a861732a`). De lock-regel mocht niet in dezelfde PR als de migratie (`UNEXPECTED_PROTECTED_BASE`), dus staat hij hier, na provider-readback.

**Readback vooraf.** `supabase_migrations.schema_migrations` bevat `20261215100000 openai_gpt5_mini_shutdown_successor_v1`. In `brain_ai_governance_registry` staan 10 OpenAI-rijen op `gpt-6.1-terra` en 0 op `gpt-5-mini`.

**Wijziging.** Regel toegevoegd aan `supabase/migration-history.lock.json`; de regressietest eist nu dat die regel er is; het learning-record markeert `production_readback_verified`. Geen runtimecode.

**Nog niet bewezen.** Een groene natuurlijke run van powerhouse-content-orchestrator, forecast-calibrator en predictive-engine, en de kosten in `brain_budget_usage`. Het incident blijft OPEN tot dat bewijs er is.
