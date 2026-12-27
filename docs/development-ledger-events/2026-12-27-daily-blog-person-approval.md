# Development ledger event — daily blog person approval

- Date: 2026-12-27
- Obligation: `powerhouse|publishing|daily-blog-held-for-person-approval|20261227-v1`
- Delivery lane: automation
- Root cause: checks on a bot-pushed branch wait for a person's approval.
- Change: revert the merge step of #6702.
- Regression: `tests/brain-daily-blog-merge-step-20261227.test.mjs`
- Rollback: protected revert.
