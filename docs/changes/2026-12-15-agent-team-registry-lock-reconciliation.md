# 2026-12-15 — lock-regel voor de agent-teamregistermigratie

Fingerprint: `powerhouse|agents|team-registry-handoff-health|20261215-v1`.

**Wat dit is.** Vervolg op PR #6443 (squash `34b981b1`). De lock-regel mocht niet in dezelfde PR als de migratie, dus staat hij hier, na provider-readback.

**Readback vooraf.** `supabase_migrations.schema_migrations` bevat `20261215120000 powerhouse_agent_team_registry_v1`. In productie geven de views 12 agents en 15 overdrachten; `powerhouse_agent_team_health_v1` toont 10 agents ok of in fout en 1 zonder eigenaar (customer).

**Wijziging.** Regel toegevoegd aan `supabase/migration-history.lock.json`; de test eist nu dat die regel er is; het learning-record markeert `production_readback_verified`. Geen runtimecode.

**Nog niet bewezen.** Dat de overdrachten echte verified rijen opleveren. De teamview toont content en data_science_ml op fout; dat blijft open.
