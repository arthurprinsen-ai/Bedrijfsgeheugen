# 2026-12-15 — RECONCILIATION — migratie-lock na provider-readback (agent-teamregister)

- **Fingerprint:** `powerhouse|agents|team-registry-handoff-health|20261215-v1`
- **Signal:** PR #6443 (squash 34b981b1) is gemerged; de lock-regel mocht niet in dezelfde PR.
- **Provider-readback:** `schema_migrations` bevat `20261215120000 powerhouse_agent_team_registry_v1`; registry 12 agents, contract 15 overdrachten, teamview leesbaar.
- **Final fix:** lock-regel toegevoegd; test eist aanwezigheid.
- **Verification boundary:** views bewezen; echte verified overdrachtsrijen en groene content en data_science_ml zijn nog EVIDENCE_DUE.
- **Rollback/last-known-good:** revert van deze PR haalt alleen de lock-regel weg.
