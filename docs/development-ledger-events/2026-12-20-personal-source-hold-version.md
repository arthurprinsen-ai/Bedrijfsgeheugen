# Personal source hold version check

Fingerprint: powerhouse|publication-recovery|linkedin_personal|scoped-claim-version|20261220-v1

Under #4198 and #6570, request 68785 selected verified external recommendations but the guarded claim updated zero rows. No provider dispatch. The unchanged blocked decision matched the database read with its exact tuple version. Use that version from the same statement as the evidence to reject concurrent changes, including evidence-only edits. Keep the existing authority, original state, channel, day, provider and publication controls. An unavailable version fails closed.

Provider readback confirmed version 20261220105000 personal_source_hold_scope in production, following 932 unchanged identities. Append only the new row. No SQL replay. Regression: tests/brain-personal-source-hold-scope-20261220.test.mjs. Verify deployed code, the original day and eventual receipt before claiming delivery.
