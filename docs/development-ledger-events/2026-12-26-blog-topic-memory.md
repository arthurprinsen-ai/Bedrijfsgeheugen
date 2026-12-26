# Development ledger event — blog topic memory

- Date: 2026-12-26
- Obligation: `content|daily-blog|topic-memory|20261226-v1`
- Delivery lane: automation
- Root cause: daily selection without memory.
- Change: 60-day subject memory in generator and orchestrator.
- Regression: `tests/brain-blog-topic-memory-20261226.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a daily blog on a new subject.
