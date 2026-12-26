# Development ledger event — www address in public LinkedIn proof

- Date: 2026-12-26
- Obligation: `powerhouse|personal-linkedin|public-proof-rejects-www-address|20261226-v1`
- Delivery lane: automation
- Root cause: the address check refused www.linkedin.com.
- Regression: `tests/brain-linkedin-personal-www-permalink-20261226.test.mjs`
- Rollback: protected revert.
- Terminal proof required: ledger row of 25 December `LIVE_PROVEN` with the existing LinkedIn ID.
