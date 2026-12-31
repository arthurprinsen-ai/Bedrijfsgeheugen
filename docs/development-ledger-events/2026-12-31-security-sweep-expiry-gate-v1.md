# Development ledger event — security sweep expiry gate

- Date: 2026-12-31
- Obligation: `powerhouse|security|daily-sweep-repair-loop|20261226-v1`
- Delivery lane: automation
- Change: explicit expiry and timestamp validation in the existing sweep; source drift fails closed.
- Regression: `tests/brain-security-sweep-expiry-gate-20261231.test.mjs`
- Rollback: protected corrective migration restoring the original function after native readback.
- Terminal proof required: exact migration, function, ACL and natural scheduler run; no production or learning promotion claimed.

The replacement explicitly reasserts the original browser-role EXECUTE revocation; no new grant. Protected source contract remains mandatory.
