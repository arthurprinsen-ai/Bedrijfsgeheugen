# Development ledger event — Mira end frame variant

- Date: 2026-12-27
- Obligation: `powerhouse|mira|middle-frame-identity-drift-start-frame-only|20261227-v1`
- Delivery lane: backend
- Root cause: no identity anchor after the first frame.
- Regression: `tests/brain-mira-end-frame-variant-20261227.test.mjs`
- Rollback: remove the end-frame constant from the accepted set.
- Terminal proof required: Instagram ID read back after a proven take.
