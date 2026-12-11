# 2026-12-11 — existing dependency obligation #6306

- Obligation: dependency|github-actions|setup-node|7|pr-6306.
- Original candidate: 607290d9a032c14c24ce055d6cdcdfbb70f68a3a; immutable merge base c3151ce47e97be441d4cb5c55afe827c91fcb997; observed main d1b450bc9ce7702c0770a8d2a1512797d88a1266.
- Original metadata failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/148480593380.
- Subsequent native closure failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/149862834648.
- Exact source delta inspected: 97 workflow paths; 35 v4 and 93 v5 references replaced by 128 v7 references; no other original diff lines.
- Candidate repair: canonical integration closure, focused positive/negative version regression and one stale version assertion; no workflow, guard or authorization policy changed by this repair.
- Required next evidence: actual historical replay, exact-head Required and CodeQL, protected synchronization/merge and applicable provider readback. Status CANDIDATE, not LIVE_BEWEZEN.
