# Development ledger event — Growth content payload

- Date: 2026-12-29
- Obligation: `powerhouse|cro|growth-content-metadata-dropped-at-payload-boundary|20261229-v1` (parent #4900)
- Delivery lane: backend
- Root cause: top-level metadata was not mirrored into the payload consumed by the existing SQL event writer.
- Regression: `tests/brain-cro-original-growth-content-payload-20261229.test.mjs`
- Rollback: revert this scoped source change through the original protected release procedure.
- Terminal proof required: exact production deployment and existing event payload readback for an eligible observed event, without weakening consent or counting a verification-only receipt as traffic, lead or sale.
