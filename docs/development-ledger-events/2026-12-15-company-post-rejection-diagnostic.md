# 2026-12-15 — DIAGNOSTIC — afgewezen bedrijfspost observeerbaar

- **Fingerprint:** `powerhouse|content|company-post-contract-failure-unobserved|20261215-v1`
- **Signal:** content-orchestrator fout om 10:50 UTC, na deploy van PR #6441 (10:49:30).
- **Final fix:** nog niet; alleen observeerbaarheid (woorden, tekens, kop van de afgewezen tekst in de foutmelding).
- **Verification boundary:** de oorzaak is EVIDENCE_DUE tot de volgende run.
- **Rollback/last-known-good:** revert van deze PR herstelt de oude foutstring.
