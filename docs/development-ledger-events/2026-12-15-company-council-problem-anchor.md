# 2026-12-15 — FIX — redactieraad erkent probleemsignaal als bronanker

- **Fingerprint:** `powerhouse|content|company-council-hold-without-anchor|20261215-v1`
- **Signal:** twee runs na #6453 (16:50 en 17:14 UTC) gaven nog een meta-notitie zonder bron.
- **Final fix:** de raadtekst noemt een ledger-onderwerp buiten recent_company_posts als geldig bronanker; poort ongewijzigd.
- **Verification boundary:** een groene natuurlijke run na uitrol is EVIDENCE_DUE.
- **Rollback/last-known-good:** revert herstelt de oude raadtekst.
