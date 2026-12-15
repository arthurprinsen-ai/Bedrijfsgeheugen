# 2026-12-15 — RECOVERY — bedrijfspost haalt editorial-contract niet na modelwissel

- **Fingerprint:** `powerhouse|content|company-linkedin-reasoning-effort-contract|20261215-v1`
- **Signal:** Heartbeat `powerhouse-content-orchestrator` meldt `COMPANY_EDITORIAL_CONTRACT_FAILED:COMPANY_READER_LENGTH_INVALID,COMPANY_ENTREPRENEUR_PROBLEM_REQUIRED` na de overgang naar gpt-6.1-terra.
- **Impact:** de dagelijkse LinkedIn-bedrijfspost wordt niet gepubliceerd.
- **Root cause (hypothese):** de bedrijfspost gebruikte het default reasoning effort van het nieuwe model; de personal-post stuurt al `low` en slaagt.
- **Final fix:** effort `low` ook voor `linkedin_company`. Het contract blijft ongewijzigd.
- **Owner:** originele ONE BRAIN content-orchestrator eigenaar.
- **Regression gate:** `tests/brain-openai-gpt5-mini-shutdown-successor-20261215.test.mjs`.
- **Verification boundary:** repository candidate. Natuurlijke run in `bg_gezondheid` ontbreekt nog; EVIDENCE_DUE.
- **Rollback/last-known-good:** revert zet effort terug op het modeldefault.
