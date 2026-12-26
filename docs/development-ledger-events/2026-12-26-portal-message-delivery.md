# Development ledger event — portal message delivery

- Date: 2026-12-26
- Obligation: `portal|customer|signature-and-feedback-confirmed-without-receipt|20261226-v1`
- Root cause: a completed request was treated as a receipt after the webhooks were retired.
- Change: signatures only through the database, messages only confirmed after the service confirms, extra work is a request.
- Regression: `tests/brain-portal-message-delivery-20261226.test.mjs`, `tests/klantportaal-tekenen-via-supabase.test.mjs`
- Rollback: protected revert.
