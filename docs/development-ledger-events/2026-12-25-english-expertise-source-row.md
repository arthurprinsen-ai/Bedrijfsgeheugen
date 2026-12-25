# Development ledger event — English source row as object

- Date: 2026-12-25
- Obligation: `powerhouse|personal-linkedin|ledger-trigger-reads-json-text-source|20261225-v1`
- Delivery lane: automation
- Root cause: the ledger trigger reads a source row that was stored as JSON text.
- Regression: `tests/brain-english-expertise-source-row-20261225.test.mjs`
- Rollback: none needed; the content is identical.
- Terminal proof required: ledger row `LIVE_PROVEN` with the existing LinkedIn ID.
