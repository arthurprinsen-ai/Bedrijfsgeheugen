# Development ledger event — brochure lead delivery

- Date: 2026-12-26
- Obligation: `site|leads|brochure-form-posts-to-retired-webhook|20261226-v1`
- Root cause: the form posted without readable response to a retired webhook.
- Change: delivery through the form service in the privacy statement, one retry, conversion only after confirmation.
- Regression: `tests/brain-brochure-lead-delivery-20261226.test.mjs`
- Rollback: protected revert.
