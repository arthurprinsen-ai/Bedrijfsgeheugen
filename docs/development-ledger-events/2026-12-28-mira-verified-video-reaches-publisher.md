# Development ledger event — Mira verified video reaches the publisher

- Date: 2026-12-28
- Obligation: `powerhouse|mira|verified-video-never-reaches-publisher|20261228-v1`
- Delivery lane: backend
- Root cause: hold decision never reconsidered, two unreadable tables, date object compared with text.
- Regression: `tests/brain-mira-verified-video-reaches-publisher-20261228.test.mjs`
- Rollback: revert the change.
- Terminal proof required: Instagram ID read back.
