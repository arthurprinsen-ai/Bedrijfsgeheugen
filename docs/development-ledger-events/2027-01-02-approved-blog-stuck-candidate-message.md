# Development ledger: approved blog stuck-candidate message

- Date: 2027-01-02
- Type: IMPROVEMENT (engineering, diagnostics only)
- Fingerprint: delivery|approved-blog|stuck-candidate-red-every-day|20270102-v1
- Signal: 14 of 14 scheduled approved-central-blog runs red since 2026-12-19; PR #6549 stuck (dirty, terminal lease, 15 days)
- Change: duplicate-obligation block names existing candidates with age and lease; gate unchanged
- Regression: tests/brain-approved-blog-obligation-dedupe-20261209.test.mjs
- Hypothesis, metric, review: named owner action makes the run recoverable; scheduled successes per 14 days; 2027-01-16
- Production: not yet merged or read back
- Closed with evidence: candidates 4d2ecf41 and 3b1d5796
