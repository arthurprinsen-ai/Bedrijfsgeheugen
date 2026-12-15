# Complete compare paths in the original Recovery Supervisor

Obligation: delivery|recovery-supervisor|complete-compare-paths|20261213-v1
Existing parent: [#4661](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4661)
Observed supervisor: [run 49153945546](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/49153945546/job/151206994788)
Protected source base: e8fd37ba85001c5f65b3124b1257ea59fd03fd29

GitHub's capped file inventory is deliberately rejected by the current supervisor. Instead of removing that safeguard, the proposal requires original provider ancestry/identity and completes capped paths with exact immutable Git commit trees, no rename collapsing, and provider subset verification. Incomplete objects, ambiguous paths, encoding errors, provider mismatches and oversized output fail closed. Existing path and shared-contract overlap checks remain authoritative, as do the ordinary drift budget, special final-catchup restriction, exact terminal lease, CAS/readback, Required and CodeQL. No new writer, scheduler, branch protection change or authorization grant.

Five local dependency-free regression tests passed, including a real temporary Git repository with 303 changed paths, an overlap outside the first 300 and rename origins. Native integration validation and the protected supervisor execution remain pending. A candidate is not a release. No claim that every affected PR will become eligible. Review only; rollback via protected revert.
