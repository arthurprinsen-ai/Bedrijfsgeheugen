# 2026-12-21 - Public error detail ratchet

- Fingerprint: `engineering|public-api|raw-error-detail-in-responses-ratchet|20261221-v1`
- Signal: own backlog candidate `public-api-raw-diagnostics-persistence-v1`; baseline 12 raw-detail response sites.
- Change: 10 sites now log server-side and return a code; ratchet test over all edge functions.
- Regression: `tests/brain-public-error-detail-ratchet-20261221.test.mjs`.
- Result metric: raw-detail sites (target 2); review 2027-01-05. No effect claimed.
