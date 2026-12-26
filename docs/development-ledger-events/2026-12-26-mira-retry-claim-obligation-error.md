# Development ledger event — Mira retry claim obligation error

- Date: 2026-12-26
- Obligation: `powerhouse|mira|retry-claim-refused-by-rejection-error-on-obligation|20261226-v1`
- Delivery lane: backend
- Root cause: router required the pristine obligation error for the retry claim.
- Regression: `tests/brain-mira-second-attempt-claim-20261226.test.mjs`
- Rollback: revert the router condition; the retry claim then stays refused.
- Terminal proof required: a real second take, proofs at 0.90 or higher, Instagram ID read back.
