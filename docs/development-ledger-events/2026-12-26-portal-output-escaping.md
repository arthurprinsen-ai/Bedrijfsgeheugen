# Development ledger event — portal output escaping

- Date: 2026-12-26
- Obligation: `portal|security|scan-content-rendered-as-html|20261226-v1`
- Root cause: scan content and report link fields were concatenated into HTML without escaping.
- Change: escape at the point of output, a strict allowlist for the report link, prototype-free sign-in parameters.
- Regression: `tests/brain-security-portal-output-escaping-20261226.test.mjs`
- Rollback: protected revert.
