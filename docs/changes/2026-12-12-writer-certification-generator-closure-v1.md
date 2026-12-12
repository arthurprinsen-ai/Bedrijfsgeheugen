# Writer certification generator closure prevention — 2026-12-12

Original failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48984924277/job/150666079333 (PR #6416). The original candidate generator omitted mandatory learning, activity ledger and human documentation.

The proposed source repair generates all three closure records before candidate publication, validates actual scope, detects competing original candidates and rechecks main. Existing producer identity, privileges, triggers, independent review, terminal writer and all release gates remain unchanged. No change to #6416, its approved path policy or its lease.

Seven deterministic local regressions passed. Native CI, protected merge and independent readback are pending. Historical certification is not current operational certification.

Independent review finding: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6417#discussion_r4899384788

Correction: reject changes to non-certification writer fields and forged derived protection state; require exact replay of the original reconciler from committed source/evidence. Ten isolated regressions pass, including the original seven and three new negative/replay cases. Native CI and independent review of the corrected head remain pending. No permissions changed.
