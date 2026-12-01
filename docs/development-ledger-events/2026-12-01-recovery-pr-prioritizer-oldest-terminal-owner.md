# Recovery prioritizer: oldest exclusive terminal owner first

Observed run 46595121012 ranked #6288 ahead of #6279 and exhausted the single-PR recovery budget on the dependent candidate. Both PRs modify netlify.toml. Provider PR timestamps prove #6279 was created 2026-11-30 19:52:20Z and #6288 2026-11-30 21:19:17Z. #6264 is explicitly Regulatory-Candidate-Type: source-observation and must not enter the terminal-delivery recovery lane. The prioritizer now places the oldest valid terminal owner first, then uses remaining drift count as a tie-breaker, and excludes source-observation from terminal-delivery eligibility. Ranking remains read-only; CAS, leases, fresh Required and CodeQL remain mandatory. Two new regression tests were added and full prioritizer suite replayed locally. No PR reordering or writer lease mutation is performed by this module.

State: CANDIDATE_PENDING_VALIDATION.
