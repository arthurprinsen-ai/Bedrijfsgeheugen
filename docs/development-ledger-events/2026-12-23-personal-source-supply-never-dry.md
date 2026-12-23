# Development ledger event — personal source supply never dry

- Date: 2026-12-23
- Obligation: `powerhouse|personal-source|reserve-locks-topic-starvation|20261223-v1`
- Delivery lane: automation
- Root cause: unused runner-ups locked their topic for 7 days and their source for good; a held day was never reconsidered.
- Change: usage requires an artifact or rejection, tiered topic rest, three candidates, hourly retry, supply health row.
- Regression: `tests/brain-personal-source-supply-never-dry-20261223.test.mjs`
- Rollback: protected revert.
- Terminal proof required: production function readback, a candidate for the open day, LinkedIn provider ID.
