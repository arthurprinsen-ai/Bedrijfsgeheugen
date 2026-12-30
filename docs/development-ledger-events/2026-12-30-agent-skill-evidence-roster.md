# 2026-12-30 — CONTRACT_CHANGE — SkillOps roster and actor binding

- Fingerprint: `brain|skillops|agent-run-roster-and-role-binding|20261230-v1`
- Owner: existing SkillOps / ONE BRAIN evidence owner, [#4912](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4912).
- Cause: a valid submitted subset could mark coverage verified; replays, insufficient role/actor binding and malformed records were not fail-closed.
- Correction: complete supplied roster reconciliation, distinct role identities, explicit agent/run binding, invalid evidence rejection; no new writer or source.
- Regression: original-source seven new tests fail; corrected 36 targeted tests pass (canonical automation lane and existing tests). Exact CI, protected source delivery and skill projection pending.
- Outcome boundary: shape validation is not trusted receipt provenance, provider execution, independent evaluation or business value. Original natural-run acceptance remains OPEN.
- Rollback: protected revert; no state or schema migration.
