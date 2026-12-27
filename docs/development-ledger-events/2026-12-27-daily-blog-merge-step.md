# Development ledger event — daily blog merge step

- Date: 2026-12-27
- Obligation: `powerhouse|publishing|daily-blog-auto-merge-ignores-dispatched-checks|20261227-v1`
- Delivery lane: automation
- Root cause: auto-merge is not evaluated after required checks that ran by dispatch.
- Change: the publisher merges its own green, up-to-date candidate through the protected endpoint.
- Regression: `tests/brain-daily-blog-merge-step-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a daily blog merged by its own workflow run and read back on the public site.
