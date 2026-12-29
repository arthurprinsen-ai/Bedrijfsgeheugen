# Development ledger event — moment pill and cookie banner

- Date: 2026-12-29
- Obligation: `website|consent|moment-pill-covers-cookie-banner-mobile|20261229-v1`
- Root cause: floating pill with a high z-index ignored the banner state.
- Change: hide the pill while the banner is shown.
- Regression: `tests/brain-consent-banner-moment-pill-20261229.test.mjs`
- Rollback: protected revert.
- Terminal proof required: production screenshot at 390 px without overlap, release.json commit_ref equal to the merge commit.
