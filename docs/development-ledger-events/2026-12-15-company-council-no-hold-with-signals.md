# 2026-12-15 — FIX — geen HOLD als probleemsignalen gevuld zijn

- **Fingerprint:** `powerhouse|content|company-council-hold-with-signals|20261215-v1`
- **Signal:** run van 17:59 UTC faalde alleen nog op lengte met een meta-notitie zonder bron.
- **Final fix:** raadtekst zegt expliciet: gevulde entrepreneur_problem_sources betekent geen HOLD; poort ongewijzigd.
- **Verification boundary:** een groene natuurlijke run na uitrol is EVIDENCE_DUE.
- **Rollback/last-known-good:** revert herstelt de vorige raadtekst.
