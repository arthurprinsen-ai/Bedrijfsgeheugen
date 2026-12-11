# 2026-12-11 — BG169 admission race: pending admission waits durably and resumes the exact head

- Type: RECOVERY / CONTRACT_CHANGE
- Fingerprint: `delivery|bg169|admission-race-pending-read-as-failure|20261211-v1`
- Incident: #4198 (evidence PR #6394)
- Owner: existing BG169 handoff in `.github/workflows/unified-brain-delivery.yml`; recovery owner existing Repository Janitor `backlog-promotion-continuation`.

## Signal
Unified Brain Delivery run 48014485052 for PR #6394 failed in "BG169 GitHub-native production transport" (exit 78) at 07:56:56Z. A fresh exact-head `hygiene / admission` check (147301658219) was in progress from 07:56:26Z to 07:57:01Z, and `test`/CodeQL re-ran until 08:03:58Z. GitHub native auto-merge merged the PR at 08:04:05Z, with no BG169 production evidence.

## Root cause
The terminal guard counted pending required checks as failures, and nothing recorded a resumable checkpoint. Two smaller contributors: transient `mergeable=null` was turned into a merge conflict, and the lease body was re-PATCHed even when it had not changed.

## Fix
Pending is now a distinct wait state (exit 75), separate from a hard block (exit 78). The step waits a bounded number of times on the same obligation, exact head and main epoch, checking that the PR is still open, the head is unchanged and the main epoch is unchanged. It then resumes the existing exact-sha squash merge. If checks are still pending when the wait ends, it writes a durable checkpoint artifact for the existing Janitor continuation and the run stays red. Required and CodeQL remain mandatory. No new scheduler or writer was added.

## Regression
`tests/brain-bg169-admission-race-resume-20261211.test.mjs` replays the original BG169 bash step against a stubbed provider (pending → resume → one exact-sha merge call; timeout → checkpoint, no merge; null mergeability → wait).

## Open evidence
Protected CI on the candidate head, protected merge, and the next natural BG169 flight proving pending → resume → `bg169-production-evidence` and then terminalizer, ONE BRAIN and skill projection readback.
