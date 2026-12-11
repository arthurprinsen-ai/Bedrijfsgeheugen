# 2026-12-11 — existing dependency obligation #6306

- Obligation: dependency|github-actions|setup-node|7|pr-6306.
- Original candidate: 607290d9a032c14c24ce055d6cdcdfbb70f68a3a; immutable merge base c3151ce47e97be441d4cb5c55afe827c91fcb997; observed main d1b450bc9ce7702c0770a8d2a1512797d88a1266.
- Original metadata failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/148480593380.
- Subsequent native closure failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/149862834648.
- Exact source delta inspected: 97 workflow paths; 35 v4 and 93 v5 references replaced by 128 v7 references; no other original diff lines.
- Candidate repair: canonical integration closure, focused positive/negative version regression and one stale version assertion; no workflow, guard or authorization policy changed by this repair.
- Required next evidence: actual historical replay, exact-head Required and CodeQL, protected synchronization/merge and applicable provider readback. Status CANDIDATE, not LIVE_BEWEZEN.


## Sequential scope repair — 2026-12-11

Required preflight rejected the full candidate (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48752918741/job/149873383715): 96 material paths, hard maximum 40. Retain the immutable full inventory at https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f. Batch 1 contains 16 workflow paths (16 upgraded references), three required closure artifacts and one verification test. The other 81 workflows remain OPEN in `brain/learning/2026-12-11-setup-node-v7-dependency-closure-v1.json`. The deferred outcome-obligation workflow and its v5 assertion are restored together to their exact baseline. Preserve any newer main changes through the original protected synchronization route. Every batch requires actual Required/CodeQL and applicable production proof. A successful first batch cannot close the entire upgrade. No scope exemption or guard change.
