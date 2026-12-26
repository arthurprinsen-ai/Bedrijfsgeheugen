# Development ledger event — current code analysis only

- Date: 2026-12-26
- Obligation: `powerhouse|security|sweep-counts-removed-analysis|20261226-v1`
- Root cause: analyses of a removed workflow keep fixed alerts open.
- Change: count only alerts whose analysis workflow still exists; unknown origins stay counted.
- Regression: `tests/brain-security-sweep-repair-loop-20261226.test.mjs`
- Rollback: protected revert.
