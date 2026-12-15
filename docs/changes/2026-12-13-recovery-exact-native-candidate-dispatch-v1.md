# Recovery Supervisor: exact native candidate dispatch

Obligation: delivery|recovery-supervisor|exact-native-candidate-dispatch|20261213-v1

Parent #4661; follow-up to #6419. The original controller must distinguish protected-main dispatch history from a native Required run on the immutable candidate branch. Native provider evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48984924277 and https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48808407106. Require exact native and history identity before accepting candidate-branch observations. Preserve failure, success and active status; no authorization, merge, dispatch or production gate is bypassed. Targeted pure-function replay against the two native payloads passed 17/17; full native CI and independent release readback are pending. Existing PR #6422 remains independent and unchanged. Rollback through protected revert.
