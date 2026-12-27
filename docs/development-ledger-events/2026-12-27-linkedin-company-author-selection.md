# Development ledger event — LinkedIn company author selection

- Date: 2026-12-27
- Obligation: `powerhouse|linkedin|second-page-makes-author-ambiguous|20261227-v1`
- Root cause: the author was chosen by the number of pages, not by its own verification.
- Change: use the verified configured page; otherwise stay ambiguous.
- Regression: `tests/brain-linkedin-company-author-selection-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a natural provider check and the scheduled company post.
