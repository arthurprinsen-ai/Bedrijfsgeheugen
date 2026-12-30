# Development ledger — company campaign reference

- Date: 2026-12-30
- Original obligation: `powerhouse|cro|company-publication-link-dropped-at-browser-boundary|20261230-v1` (parent #4900)
- Lane: backend + website; authentication and original DataHub writer unchanged.
- Root cause: existing public campaign redirect emits the exact registered key but neither browser transport preserves it; original DataHub requires registry/provider proof before enrichment.
- Regressions: `tests/brain-cro-publication-link-first-touch.test.mjs` and `tests/brain-cro-publication-campaign-validation.test.mjs`.
- Rollback: scoped revert through original protected branch and exact provider readback. No database migrations or backfill.
- Terminal evidence: exact protected deployment of both original browser and ingestion sources plus actual suitable persisted event referencing the same registered company provider ID. No fabricated traffic; independent qualified buyer and paid-order proof remain open.
