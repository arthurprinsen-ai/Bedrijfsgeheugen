# BG169: resume after pending admission without losing the obligation

Date: 2026-12-11
Original incident: [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
Recovery candidate: [#6402](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6402)

## Problem and change
The original BG169 transport treated an in-progress exact-head required check as a terminal failure, losing its continuation even though the original PR could later merge. The candidate distinguishes pending from failed checks, waits for the same obligation/head/main epoch within its existing bounded retry policy, and records a durable checkpoint for the existing Repository Janitor continuation if still pending. Conflicts, failed checks, stale head/epoch and successors remain hard blocks. An unchanged lease is not written again.

## Candidate admission recovery
[Required run 48747602776](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48747602776) rejected the first candidate because a direct canary entry point was not a canonical brain-test path. The correction retains all required security-sensitive evaluation modes and executes both unchanged original delivery regression suites through the existing canonical canary entry point. The additional separate change document satisfies the existing material integration-bundle documentation requirement; no protected gate or writer authority is changed.

## Acceptance and rollback
Protected checks must pass on the corrected immutable head, followed by the original protected merge and independent production readback. A subsequent natural BG169 execution must prove pending-to-resume and produce its native evidence; terminalizer, ONE BRAIN and skill projection readback remain required. No merge, deployed result or verified learning outcome is claimed here. If regression occurs, use the existing protected recovery/revert procedure, retaining the original obligation and evidence.
