# Moment pill no longer covers the cookie banner

- Date: 2026-12-29
- Problem: on a first mobile visit the floating "Neem je moment" pill covered the consent text.
- Change: hide the pill while the cookie banner is shown (`assets/rituals-belevenis.css`), stylesheet version bumped in the generator.
- Hypothesis: a readable banner raises banner choices per mobile human session. Review 2027-01-12.
- Honest limit: about 18 mobile human sessions in 30 days, so the click effect cannot be proven. The visual fix is checked on production.
- Rollback: protected revert.
