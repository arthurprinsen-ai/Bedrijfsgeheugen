# 2026-12-15 — RECONCILIATION — migratie-lock na provider-readback (token-poort generators)

- **Fingerprint:** `powerhouse|security|public-paid-edge-functions-token-gate|20261215-v1`
- **Signal:** PR #6449 (squash 1878c43e) gemerged; lock-regel hoort in een aparte PR.
- **Provider-readback:** migratie 20261215150000 aanwezig; beide cron-jobs via bg_roep_functie; beide functies geven 401 zonder token.
- **Final fix:** lock-regel toegevoegd; test eist aanwezigheid.
- **Verification boundary:** groene natuurlijke run met token op 2026-12-16 06:10 en 06:31 UTC is EVIDENCE_DUE.
- **Rollback/last-known-good:** revert haalt alleen de lock-regel weg.
