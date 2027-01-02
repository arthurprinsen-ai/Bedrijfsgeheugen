# Improvement candidates get a recorded result

- New function `powerhouse_record_optimization_outcome_v1` writes the result of an improvement candidate. It refuses a result without metric, baseline, observation, sample size, source and stated limit.
- `KEEP` needs at least 30 observations. Closed decisions are not reopened or overwritten. The function approves nothing.
- The innovation skill now uses this step instead of a note, and names why new candidates stopped: the intake source has been empty since 21 November 2026.

Three candidates were measured and closed on 2 January 2027: 0 of 15 had a result, now 3 of 15. No revenue or quality effect is claimed.

Rollback: drop the function; the candidate table and its rows do not change.
