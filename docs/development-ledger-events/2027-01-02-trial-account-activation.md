# Development ledger: trial account activation

- Cause: the trial writer introduced provider `trial`; the activation reader kept filtering on `mollie` and `stripe`.
- Change: `netlify/functions/_portal-project-store.mjs`, one filter, plus a regression test on the real query.
- Proof due: production release contains this commit; the first real trial customer reaches the portal. No trial was started in production for this change.
