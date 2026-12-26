# Development ledger event — portal signed reload

- Date: 2026-12-26
- Obligation: `portal|customer|duplicate-login-script-reloads-forever|20261226-v1`
- Root cause: two copies of the login script stored a different version of the same offer.
- Change: the shared script steps aside for the page version and carries the signature itself.
- Regression: `tests/brain-portal-signed-reload-20261226.test.mjs`
- Rollback: protected revert.
