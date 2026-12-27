# Development ledger event — hygiene run and its own deleted branches

- Date: 2026-12-27
- Obligation: `github|repository-hygiene|compare-on-branch-deleted-in-same-run|20261227-v1`
- Delivery lane: backend
- Root cause: stale branch list compared after the run deleted those branches (404).
- Regression: `tests/brain-repository-hygiene.test.mjs` (3 new tests, 2 fail on the old script)
- Rollback: revert the commit; no data changes.
- Terminal proof required: the hygiene run on the exact main commit ends success and its report lists the closed candidates.
