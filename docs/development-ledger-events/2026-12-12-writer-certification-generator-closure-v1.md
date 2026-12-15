# Writer certification generator prevention — source preparation

- Obligation: delivery|writer-certification-generator|integration-closure|20261212-v1
- Historical failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48984924277/job/150666079333
- Seven isolated regressions passed; no production result or authorization asserted.
- Source-only candidate; preserve original #6416 and existing writer fences.

Independent review finding: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6417#discussion_r4899384788

Correction: reject changes to non-certification writer fields and forged derived protection state; require exact replay of the original reconciler from committed source/evidence. Ten isolated regressions pass, including the original seven and three new negative/replay cases. Native CI and independent review of the corrected head remain pending. No permissions changed.
