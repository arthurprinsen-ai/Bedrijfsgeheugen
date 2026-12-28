# Development ledger event — migration lock append planner

- Date: 2026-12-28
- Obligation: `engineering|migration-lock|append-planner-replaces-manual-lock-rows|20261228-v1`
- Delivery lane: backend
- Root cause: lock rows are written by hand after every applied migration; 11 lock-only pull requests in 14 days.
- Change: append-only generator with refusals, in the existing parity report tool.
- Regression: `tests/brain-migration-lock-append-planner-20261228.test.mjs`
- Rollback: protected revert; the tool is read-only unless `--append-lock` is passed.
- Terminal proof required: review 2027-01-12, lock-only pull requests per 14 days against the baseline of 11.
