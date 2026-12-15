# Complete Git tree proof for same-owner recovery — 2026-12-12

## Observed problem
The existing supervisor correctly rejects truncated compare inventories and stops after two refreshes. Original PRs #6313 and #6335 are still leased to powerhouse-terminal-delivery. Their six-path candidates were prepared with both original head and protected main as parents, and native comparison and path-level parity were observed. Batch 7 #6414 is LIVE_BEWEZEN at aea1d5fffddef28e89b02c4e427034813269dc95; terminal proof: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48885040465.

## Implementation
Extend the existing reviewed-epoch verifier and canonical GitHub adapter with complete, recursive Git tree verification. Reconstruct every directory's Git tree hash (including modes and directory ordering); reject truncated, missing, duplicate, malformed and colliding paths. Check the original and prepared scope, original and main path parity, ordered parents, source blob identity, and exactly the reviewed setup-node version-only transform. Verify current PR identity and main again after reading. The existing runner exposes an exclusively GET-based review function; it neither acquires a lease nor changes a ref or approval. All existing protected-workflow and approved-path restrictions remain unchanged.

## Evaluation
Sixteen focused additional regressions in tests/brain-writer-reviewed-epoch.test.mjs cover positive complete-tree proof and native GET-only access, truncated or incomplete trees, duplicates and path collisions, scope and main drift, functional preservation, workflow changes and blob/mode substitution, ancestry and concurrent identity drift. Existing tests remain intact. Native Required and CodeQL must run; no local execution or production claim is made.

## Original-owner recovery
https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/9445ba3c5e49ba3d1d73d8d7f8480b4c0e9e5cd7 and https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/8cd1a7501c8820dd99f6ddb385a047681d8a5af8 are prepared review inputs only. The original owner must revalidate current identity and obtain a separately approved execution route; the existing reviewed v2 consumer is explicitly not authorized to write. Do not reset drift counters, grant new scope or bypass required checks. Neither original PR nor historical #6404/#6405 nor existing security incidents are closed by this change.

## Admission recovery
Native Required run https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48945693384 failed with LEARNING_EVALUATION_TESTS_REQUIRED:shadow. Keep security_sensitive=true and supply historical replay, shadow and canary evaluation modes, with two additional deterministic tests for identical independent GET-only review and fail-closed tampered/incomplete proof. These are isolated fixtures, not a live-provider or production canary claim. Native execution and terminal readback remain pending.
