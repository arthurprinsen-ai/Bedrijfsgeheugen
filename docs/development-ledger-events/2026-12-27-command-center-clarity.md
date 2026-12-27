# Development ledger event — Command Center clarity

- Date: 2026-12-27
- Obligation: `powerhouse|command-center|red-without-readable-cause|20261227-v1`
- Root cause: one red status for different causes; handoffs and decisions not visible.
- Change: plain words, kind of red, handoff panel, owner decisions, search loop cause.
- Regression: `tests/brain-command-center-clarity-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: production deploy readback and an admin view of the page.
