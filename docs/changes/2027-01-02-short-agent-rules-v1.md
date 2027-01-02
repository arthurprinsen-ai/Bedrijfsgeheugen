# Short agent rules, full history in an archive

`AGENTS.md` went from 338,342 characters to a short core. Every earlier section is kept word for word in `docs/brain/agent-rules-archive-2026.md` and stays binding; agents search it by topic instead of reading all of it.

Tests that check an older rule now read the archive. Their assertions did not change. A new test keeps the core under 12,000 characters and checks that every file it points to exists.

The agent team skill describes the way of working: one owner, at most three open tasks, a receipt by the receiver and a check by someone else.

Rollback: revert this pull request. Review: 16 January 2027.
