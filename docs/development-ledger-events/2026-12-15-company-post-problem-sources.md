# 2026-12-15 — FIX — bedrijfspost krijgt mkb-probleemcontext

- **Fingerprint:** `powerhouse|content|company-post-without-problem-context|20261215-v1`
- **Signal:** vijf company-runs op rij met een meta-notitie (geen bron aangeleverd), bij steeds een andere aanbeveling.
- **Final fix:** het bedrijfskanaal leest de canonieke probleemsignaal-ledger read-only; poort ongewijzigd.
- **Verification boundary:** een groene natuurlijke run na uitrol is EVIDENCE_DUE.
- **Rollback/last-known-good:** revert herstelt de oude input zonder probleemcontext.
