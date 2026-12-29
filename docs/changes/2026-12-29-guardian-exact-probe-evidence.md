# Security Guardian — exact observation evidence

Original obligation: `powerhouse|security|guardian-exact-probe-evidence|20261229-v1`.

The original sender and receiver share one reviewed probe inventory. Each report now includes stable domain-separated observation identities, rejects missing/duplicate/unreviewed identities, and correlates each non-verified observation with its deterministic incident reference. Existing OIDC, monitoring cadence, aggregate private store and incident ownership remain unchanged. No additional producer, provider permission or mutation is introduced.

**Acceptance:** protected exact-candidate Required, hygiene/admission, CodeQL, Netlify provider function readback, and the original naturally scheduled receipt. The old schema fails closed during a transition if the deployed producer and receiver do not match. Old evidence must not turn green; do not bypass the guard or repeatedly dispatch. A verified receipt is bounded evidence, not proof of immunity or independently held backup/restore.

Regression: `tests/brain-security-guardian-continuous-20261120.test.mjs`. Rollback: original protected revert of both producer and receiver. No production security findings or customer data recorded here.
