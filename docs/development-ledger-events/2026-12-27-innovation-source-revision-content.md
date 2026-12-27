# Development ledger event — innovation source revision follows content

- Date: 2026-12-27
- Obligation: `powerhouse|innovation|source-revision-is-row-touch-not-content|20261227-v1`
- Delivery lane: automation
- Root cause: `source_revision` was the row timestamp, so a touch without content change invalidated 12 of 15 reviews.
- Change: a revision moves only when reviewed content changes; pinned one-time restore of the reviewed revision.
- Regression: `tests/brain-innovation-source-revision-content-20261227.test.mjs`
- Rollback: protected revert; replaced revisions are kept in the obligation evidence.
- Terminal proof required: readback of 15 obligations and one successful daily self-evolution run.
