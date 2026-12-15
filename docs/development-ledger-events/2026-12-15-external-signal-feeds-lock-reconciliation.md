# 2026-12-15 — RECONCILIATION — migratie-lock na provider-readback (externe-signaalfeeds)

- **Fingerprint:** `powerhouse|data|external-signals-not-reaching-ml-content|20261215-v1`
- **Signal:** PR #6446 (squash 14ef351a) gemerged; lock-regel hoort in een aparte PR.
- **Provider-readback:** migratie 20261215140000 aanwezig; brief 25 rijen, daily 555, contract 17 overdrachten, seo 4 componenten ok.
- **Final fix:** lock-regel toegevoegd; test eist aanwezigheid.
- **Verification boundary:** daadwerkelijk gebruik door ML en content is EVIDENCE_DUE.
- **Rollback/last-known-good:** revert haalt alleen de lock-regel weg.
