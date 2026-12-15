# Writer certification recovery source candidate event

Obligation: delivery|writer-certification|same-owner-recovery-handoff|20261213-v1

Parent: #4661 / #4198; original certification candidate #6416.

Protected source baseline: 74e120c2bf2497f90da315498aa5ddada42323d7

Historical Required failure: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48984924277/job/150666079333

Existing recovery handoff: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6416#issuecomment-7653574376

The existing duplicate rejection remains mandatory. This source proposal adds a typed, non-authorizing original-owner diagnostic to the existing certification producer and two focused regressions. It cannot consume an approved manifest, claim a lease, dispatch, write the original candidate branch or close #6416. No policy, approval, Required, CodeQL or deployment gate changes. Source patch SHA-256: 06e07b1f7a03c8a61346b6fc40d5fb8e00a2d731576dbb6052d1ceab20dd51fd. Prior synthetic preview tests: 30/30; focused source-excerpt tests: 5/5. Full native preflight could not run locally because the complete checkout was unavailable (DNS failure). Native tests, independent review, protected delivery and original-owner receipt remain due. Rollback: protected revert of this source-only candidate.
