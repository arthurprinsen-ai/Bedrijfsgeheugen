# Development ledger: experiment closure tells the truth

- Cause: closure label written without an evidence check; no closing rule for planned experiments outside the calendar.
- Change: migration `20270102182000_experiment_closure_truth_v1`, closure skill, one corrected number in the team skill.
- Proof due: production readback (111 duplicate, 49 published without measurement, 15 not carried out, 0 stale), then the migration lock row in its own pull request.
