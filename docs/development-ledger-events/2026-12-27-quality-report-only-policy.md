# Development ledger event — report-only policy messages

- Date: 2026-12-27
- Obligation: `powerhouse|quality|report-only-policy-counted-as-failure|20261227-v1`
- Root cause: two gates contradicted each other; report-only announcements counted as runtime failures.
- Change: exact classification, count stays in the report.
- Regression: `tests/brain-quality-report-only-policy-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a deep-frontend run on main.
