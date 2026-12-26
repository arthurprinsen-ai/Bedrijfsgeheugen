# Development ledger event — security sweep and repair loop

- Date: 2026-12-26
- Obligation: `powerhouse|security|daily-sweep-repair-loop|20261226-v1`
- Delivery lane: automation
- Root cause: provider evidence came from one-off sessions and expired; code alerts had no reader; the dependency scan was blind without a lockfile; security had no heartbeat component.
- Change: daily catalog sweep with bounded reversible repair in the original mux, code and dependency sweep in the original workflow, incidents and maturity in the existing Brain register.
- Regression: `tests/brain-security-sweep-repair-loop-20261226.test.mjs`
- Rollback: protected revert plus the stored undo statements.
- Terminal proof required: a natural mux run, both GitHub-side controls read back, and `security` visible in team health.
