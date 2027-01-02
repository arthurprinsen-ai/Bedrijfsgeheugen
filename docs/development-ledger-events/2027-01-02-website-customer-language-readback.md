# 2027-01-02 — pricing readback oracle customer language

- Original #5615/#6811 public labels live; Netlify exact deployment verified.
- Native Production Release Readback failed on stale literal price label 165027068793.
- Correct its existing two pricing verifiers to consume the shared vocabulary and reject retired or missing labels. Preserve plan, CTA, language and interaction checks.
- Evidence: local RED on original check and mixed vocabulary, GREEN 21 tests; check against captured current production pricing HTML passed. Native protected release/readback still due.
