# Development ledger event — daily blog keeps the active check

- Date: 2026-12-27
- Obligation: `powerhouse|publishing|daily-blog-cancels-running-required-test|20261227-v1`
- Delivery lane: automation
- Root cause: a running required test looked missing and was cancelled by a second start.
- Change: look for a running workflow on the same commit first.
- Regression: `tests/brain-daily-blog-keep-active-check-20261227.test.mjs`
- Rollback: protected revert.
