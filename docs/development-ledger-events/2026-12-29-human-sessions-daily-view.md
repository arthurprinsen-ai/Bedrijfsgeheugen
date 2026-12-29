# Development ledger event — human sessions daily view

- Date: 2026-12-29
- Obligation: `engineering|measurement|human-sessions-mix-two-epochs|20261229-v1`
- Delivery lane: backend
- Root cause: window totals of non-robot sessions mix the pre-v6 cluster (2,798 of 2,887 in 30 days) with the clean epoch from 16 Dec.
- Change: read-only view with epoch flag and engagement tiers.
- Regression: `tests/brain-human-sessions-view-20261229.test.mjs`
- Rollback: protected revert; drop the view (no dependants).
- Terminal proof required: migration applied on the provider, view read back, lock row landed; review 2027-01-12.
