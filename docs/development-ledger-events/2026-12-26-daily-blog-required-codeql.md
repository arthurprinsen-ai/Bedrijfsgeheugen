# Development ledger event — daily blog required CodeQL

- Date: 2026-12-26
- Obligation: `delivery|daily-blog|required-codeql-and-branch-sync|20261226-v1`
- Delivery lane: automation
- Root cause: two required checks never ran on the bot pull request and nothing synced its branch.
- Change: branch sync and CodeQL dispatch in the existing hourly publisher.
- Regression: `tests/brain-daily-blog-required-codeql-20261226.test.mjs`
- Rollback: protected revert.
- Terminal proof required: one daily blog merged by its own workflow.
