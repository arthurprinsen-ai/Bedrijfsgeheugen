# Development ledger event — composer repeated failure cooldown

- Date: 2026-12-28
- Obligation: `sales|composer|same-failing-actions-reevaluated-every-run|20261228-v1`
- Delivery lane: backend
- Root cause: the same 11 actions were evaluated 110 times a day and none passed from 22 to 27 December.
- Change: 24 hour cooldown after 3 failed evaluations, outside the quality gate.
- Regression: `tests/brain-composer-repeated-failure-cooldown-20261228.test.mjs`
- Rollback: protected revert.
- Terminal proof required: Edge function read back from production after the Supabase GitHub Integration, then review 2027-01-11.
