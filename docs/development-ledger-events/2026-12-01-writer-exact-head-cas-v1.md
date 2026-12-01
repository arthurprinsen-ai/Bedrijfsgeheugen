# Reviewed writer exact-head CAS transport

Incident #4198: existing V2 is read-only. Add an inert adapter for GitHub GraphQL createCommitOnBranch with expectedHeadOid, scoped hashes and immutable write snapshot. A trusted caller must provide actual manifest and active lease proof; no production caller, approval policy or workflow is changed. Main epoch readback cannot make the cross-provider lease and GitHub mutation atomic. Ten mocked regression tests passed; the actual provider, caller authority and same-lineage durable transitions remain unverified. No existing writer branch is modified.

State: CANDIDATE_PENDING_VALIDATION.
