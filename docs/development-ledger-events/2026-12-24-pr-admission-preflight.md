# 2026-12-24 - PR admission preflight

- Fingerprint: `engineering|delivery|pr-admission-preflight-before-open|20261224-v1`
- Signal: own measured failures (PR #5211 missing metadata; `SCOPE_CONTAMINATED` on 2026-12-24 from a split `Change-Scope`).
- Change: read-only tool `tools/delivery/pr-admission-preflight.mjs` that reuses the real admission parsers.
- Regression: `tests/brain-pr-admission-preflight-20261224.test.mjs` (10 tests).
- Result metric: pull requests per 14 days whose first admission run fails on metadata or scope; review 2027-01-08. No effect claimed.
