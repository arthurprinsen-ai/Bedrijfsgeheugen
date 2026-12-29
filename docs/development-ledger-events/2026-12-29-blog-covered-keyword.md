# 2026-12-29 — Daily blog compares covered keywords

- Fingerprint: `content|daily-blog|covered-keyword|20261229-v1`
- Cause: the repeat guard compared forecast names, not the search question.
- Change: `markCoveredBlogKeywords` marks a forecast whose search question contains a focus keyword of the last 60 days.
- Proof: `tests/brain-blog-covered-keyword-20261229.test.mjs`; replay on production recommendations of 28 and 29 December.
- Status: live proof pending the selection of 30 December 2026.
