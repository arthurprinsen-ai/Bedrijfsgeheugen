# A trial customer can open the portal account

Every purchase button on `/prijzen` starts the 30-day trial. The trial creates the organisation, the invitation and a subscription with provider `trial`. Account activation then looked only for provider `mollie` or `stripe` and refused the customer.

- `resolvePaidInvitation` now also accepts provider `trial`, with the same status check as before.
- Ended trials, unknown providers, unconfirmed addresses and ambiguous invitations still give no access.
- Prices, packages, the payment route and permissions are unchanged.

Test: `node --test tests/brain-trial-account-activation-20270102.test.mjs`. It runs the real store query against example rows.

Rollback: revert this commit; no data or schema changes.
