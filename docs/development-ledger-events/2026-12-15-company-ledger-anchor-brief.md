# 2026-12-15 — FIX — bedrijfspost: één bronopdracht in plaats van twee

- **Fingerprint:** `powerhouse|content|company-news-vs-ledger-brief-conflict|20261215-v1`
- **Signal:** vijf prompt-only fixes zonder effect; run blijft een meta-notitie geven.
- **Final fix:** orchestrator zet een ongebruikt probleemsignaal als bronanker in de modelweergave; poort ongewijzigd.
- **Verification boundary:** een groene natuurlijke run na uitrol is EVIDENCE_DUE.
- **Rollback/last-known-good:** revert herstelt de vorige invoer.
