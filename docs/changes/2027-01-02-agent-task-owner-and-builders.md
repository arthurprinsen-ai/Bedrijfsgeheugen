# The task guard protects the owner and remembers every builder

- An update can no longer write an owner that is not a registered agent. A damaged row can still move and be repaired.
- Every builder of a task stays in `evidence.builders`. None of them can be `verified_by`.
- The team skill explains how a coordinator lands a round, and why `git stash` is not used in worktrees.

- The forecast quality panel in the portal stays for customers; the panel about our own improvement loop is for the owner only.

This change lands together with the outcome recorder of innovation and the AFAS and Exact article of seo.

Test: `node --test tests/brain-agent-task-owner-builders-20270102.test.mjs`. Rollback: apply the guard from `20270102170000` again in a new migration.
