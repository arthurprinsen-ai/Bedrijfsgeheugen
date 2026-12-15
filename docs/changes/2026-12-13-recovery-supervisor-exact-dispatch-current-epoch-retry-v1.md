# Recovery supervisor: exact-dispatch history and current-epoch retry

Obligation: delivery|recovery-supervisor|exact-dispatch-current-epoch-retry|20261213-v1

Original failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/49045706123/job/150862484480

Original supervisor: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/49045650888/job/150862291946

A changed PR timestamp is not sufficient to retry a stale terminal lease. Native workflow_dispatch executes on main but has an exact immutable PR/head title. Preserve the existing admission and lease gates; do not make a new writer or bypass shared-file blockers. The original #6370/#6293/#6299 obligations remain open. Local focused tests and shell syntax passed. Protected review/CI, merge, production and a natural-run readback remain pending.

Native admission failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/49091833534/job/151009879511

Correction: move the six new regression cases into the canonical brain test namespace; preserve the original ranking suite and execute both in the existing supervisor. Validate the original unmodified learning gate for all three required modes. No writer authority or gate changed.

Native automation regression: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/49092415983/job/151012368110

Retain the original real timestamp predicate before the stronger epoch guard. The original metadata-regex regression is unchanged. Actual historical provider run 49045706123 was replayed on the prior corrected head and correctly denied stale retry; this is isolated replay, not scheduled production proof.
