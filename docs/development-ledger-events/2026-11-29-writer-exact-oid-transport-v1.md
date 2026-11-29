# Exact OID transport — candidate recovery evidence

Obligation: delivery|recovery|exact-oid-transport|20261129-v1. PR #6237, parent P0 #4198.

Standalone GraphQL createCommitOnBranch transport was committed as 935ad42c3fe7cf8d27dbb437e08bdcc47402767a. Eight isolated mocked tests passed before the byte-identical rename to tests/brain-writer-exact-oid-transport.test.mjs, commit 6d923fab3fb3d997dc60587d4bd50984e878b743. Blob 9afa8e4a9237c00b4efff1b4adb4630495618396 is unchanged. Native admission attempt 1 rejected missing metadata; attempt 2 rejected the unclassified tests/writer path; run 46304648837 reported ADMITTED and FIRST_TIME_RIGHT_PREBUILD_READY but failed integration closure for missing ledger, learning and documentation. This bundle records those failures and corrective actions; it does not certify full CI or production.

Prevention: before candidate creation verify machine-readable obligation, lane, base SHA, exact scope, path classification, and all three material closure artifacts in the same lineage. Preserve original-owner controls, independent authorization, exact lease and protected gates. No terminal writer lease, production deploy, or independent provider mutation proof is claimed. The transport remains standalone; the existing reviewed union uses two-parent commits and cannot be replaced by this single-parent GraphQL transport without contract review. PostgreSQL replay, global provider reservation and protected runtime integration remain open.

Evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46302384165/job/141475703571 and https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46304648837/job/141477109351.
