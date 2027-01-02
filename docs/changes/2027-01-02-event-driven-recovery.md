# Recovery starts when checks finish

GitHub started the recovery supervisor 8 times in 48 hours instead of about 570. It now also starts when a `Required test` run completes. It reads protected main only, keeps its circuit breaker and has one run pending at most. The schedule stays as a safety net.

The regulatory observation writer follows its own pull request. Green but behind main: it updates the branch, binds the body to the new head and starts the same checks again, at most three times. A failed check or a timeout ends the run red with the reason. No check is skipped.
