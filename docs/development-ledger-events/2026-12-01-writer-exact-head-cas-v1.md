# Reviewed writer exact-head CAS transport

Incident #4198: existing V2 is read-only. Add an inert adapter for GitHub GraphQL createCommitOnBranch with expectedHeadOid, scoped hashes and immutable write snapshot. A trusted caller must provide actual manifest and active lease proof; no production caller, approval policy or workflow is changed. Main epoch readback cannot make the cross-provider lease and GitHub mutation atomic. Eleven mocked regression tests passed, including an isolated authorization canary; the actual provider, caller authority and same-lineage durable transitions remain unverified. No existing writer branch is modified.

State: CANDIDATE_PENDING_VALIDATION.

Admission run 46681660410 required a security-sensitive canary evaluation. The isolated mock test is registered for canary; actual provider canary remains outstanding.

Full BRAIN backend run 46683188810 found six missing combined English translation keys from the already merged weekblog. Add only those keys in a separate cache patch as a release dependency; preserve existing cache and all guards. Full protected validation remains pending.
