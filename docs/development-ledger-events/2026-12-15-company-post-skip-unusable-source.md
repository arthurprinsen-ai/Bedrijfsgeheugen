# 2026-12-15 — FIX — bedrijfspost slaat onbruikbare bron over

- **Fingerprint:** `powerhouse|content|company-post-unusable-source-repicked|20261215-v1`
- **Signal:** content-orchestrator fout sinds 10:24 UTC; diagnose uit PR #6445 toont een notitie van 38 woorden over het Euronews-artikel.
- **Final fix:** aanbeveling op skipped na falende redactiepoort (fail-open); poort ongewijzigd.
- **Verification boundary:** een groene natuurlijke run is EVIDENCE_DUE; de bovenstroomse brongeneratie blijft open.
- **Rollback/last-known-good:** revert herstelt het oude gedrag (zelfde bron elke run).
