# 2026-12-15 — lock-regel voor de externe-signaalfeeds

Fingerprint: `powerhouse|data|external-signals-not-reaching-ml-content|20261215-v1`.

**Wat dit is.** Vervolg op PR #6446 (squash `14ef351a`). De lock-regel mocht niet in dezelfde PR als de migratie.

**Readback vooraf.** `schema_migrations` bevat `20261215140000`. In productie geeft `powerhouse_external_signal_brief_v1` 25 rijen (3 bevestigd), `powerhouse_external_signal_daily_v1` 555 rijen, het overdrachtscontract 17 overdrachten, en het seo-agent 4 eigenaar-componenten met status ok.

**Wijziging.** Lock-regel toegevoegd, test eist hem, learning-record markeert `production_readback_verified`. Geen runtimecode.

**Nog niet bewezen.** Dat het ML-agent en het content-agent de feeds daadwerkelijk lezen.
