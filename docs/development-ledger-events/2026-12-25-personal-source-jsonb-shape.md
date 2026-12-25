# Development ledger event — personal source evidence stored as JSON text

- Date: 2026-12-25
- Obligation: `powerhouse|personal-linkedin|source-evidence-jsonb-text-shape|20261225-v1`
- Delivery lane: automation
- Root cause: double-encoded jsonb parameter plus a publisher check that did not normalize the row.
- Change: normalized read, single encoding on write, bounded hourly recheck in the existing loop.
- Regression: `tests/brain-personal-source-jsonb-shape-20261225.test.mjs`
- Rollback: protected revert.
- Terminal proof required: three deployed functions, first English post with LinkedIn provider ID.
