# Development ledger event — hidden hero video

- Date: 2026-12-27
- Obligation: `website|performance|hidden-hero-video-downloaded-on-mobile|20261227-v1`
- Root cause: deferred loader ignored visibility.
- Change: skip a video without a rendered box.
- Regression: `tests/brain-hidden-hero-video-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a green deep-frontend run on main.
