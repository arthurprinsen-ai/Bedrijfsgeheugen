# Development ledger event — Delivery evidence

- Date: 2026-12-27
- Obligation: `powerhouse|delivery-evidence|registered-source-without-writer|20261227-v1`
- Root cause: two required evidence sources had no automatic writer.
- Change: hourly readback of GitHub main and the live Netlify deploy in the existing sync function.
- Regression: `tests/brain-delivery-evidence-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: both sources `fresh` from a scheduled run in production.
