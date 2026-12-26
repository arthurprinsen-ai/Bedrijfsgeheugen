# Development ledger event — blog topic memory and required CodeQL

- Date: 2026-12-26
- Obligation: `content|daily-blog|topic-memory-and-required-codeql|20261226-v1`
- Delivery lane: automation
- Root cause: selection without memory; required CodeQL never dispatched for the bot pull request.
- Change: 60-day subject memory in generator and orchestrator; branch sync and CodeQL dispatch in the publisher.
- Regression: `tests/brain-blog-topic-memory-20261226.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a daily blog on a new subject, merged by its own workflow and live.
