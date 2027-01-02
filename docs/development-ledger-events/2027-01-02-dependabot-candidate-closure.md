# Development ledger: Dependabot candidate closure

- Cause: Dependabot cannot write metadata or closure files; the weekblog writer did not start its checks.
- Change: one step in the recovery supervisor, a check start in the weekblog writer, a version floor in the locale test.
- Proof due: one Dependabot npm pull request on main without a commit, merge or close by a session.
