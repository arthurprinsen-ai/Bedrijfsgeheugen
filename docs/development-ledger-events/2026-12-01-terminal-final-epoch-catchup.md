# One-time bounded final epoch catch-up for terminal owner

Observed 1 December 2026: PR #6279 had consumed its two ordinary main-drift refreshes and was blocked by `BEHIND_MAIN` after unrelated renderer PR #6287 moved `main` to `262df89c1b12911872f34ccef918a55741c9079b`. The candidate head remained `79a6634640bfd3c113d0fabb7f255faa4478face`; its Required tests, Python and JavaScript/TypeScript CodeQL, Netlify build parity, redirect/header rules and full website browser regression were successful.

The recovery supervisor now has a narrowly scoped final catch-up guard. It admits only PR #6279 and its existing `powerhouse-terminal-delivery` lease after exactly two ordinary refreshes. The main delta must be one or two commits, the candidate and main diffs must be complete, all changed paths including rename origins must be disjoint, delivery hygiene contract overlap must be empty, no Required/CodeQL run may remain active, and all 13 named checks must be successful on the exact candidate SHA. Before the native `update-branch` compare-and-swap, the PR body is moved to `MAIN_SYNC` and the marker `Writer-Lease-Final-Catchup: USED` is persisted and independently read back. The normal `MAX_MAIN_DRIFT_REFRESHES` remains 2; the final catch-up cannot be reused.

Six focused regression tests passed locally. This is not a production completion claim: the control-plane change still requires protected CI, BRAIN release, a verified final branch refresh, protected merge, and independent production readback.

State: CANDIDATE_PENDING_VALIDATION.
