# Development ledger event — Mira verified job identity reference

- Date: 2026-12-28
- Obligation: `powerhouse|mira|verified-take-cannot-be-stored|20261228-v1`
- Delivery lane: backend
- Root cause: router and database guard disagreed on a required field.
- Regression: `tests/brain-mira-verified-job-identity-reference-20261228.test.mjs`
- Rollback: revert the change.
- Terminal proof required: a verified job stored without the caller supplying the field.
