# Content loop reaches the blocked-claim repair — 17 December 2026

Obligation: `content-loop|blocked-claim-recovery|reachable|v1`.

The company post stayed blocked after its publication lease expired, because no scheduled run called the existing repair. The publisher now has a `recover_only` mode that runs only that repair, with the same guards, and the content loop calls it before preparation. No gate changed.
