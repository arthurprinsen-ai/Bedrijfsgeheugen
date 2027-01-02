# Development ledger: unsent email handoffs

- Cause: no end state for an unsent email or an empty newsletter day.
- Change: migration `20270102141500_unsent_email_handoff_closes_v1`.
- Proof due: production readback, then the migration lock row in its own pull request.
- Change: migration `20270102142500_agent_task_guard_v1`, limit of three open agent tasks and an independent check before closing.
