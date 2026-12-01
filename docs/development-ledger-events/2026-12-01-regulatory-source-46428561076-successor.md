# Direct regulatory source successor — run 46428561076

The original protected source observation is retained byte-for-byte (`7d8b9d671f4eaa86b28128617bc87cfc880e396a`) from PR #6264. The provider run's authoritative source fetch, raw observation ingest and artifact preservation succeeded. Compared to the current source state on main, only the newer NCSC observation and top-level observation timestamp change; the NCSC previous SHA256 equals the current source SHA256. The three EUR-Lex observations remain unchanged (HTTP 202); this does not assert verified EU documents or a legal change.

The successor adopts the original obligation `regulatory-source-watch-46428561076` and explicitly supersedes #6264, following the existing verifyOpenRegulatoryPredecessor and regulatory-owner-terminal-retirement contracts. Four deterministic provenance tests passed, including fail-closed cases for unmerged successor and blob/head/obligation drift. The original source candidate and lease remain untouched. Candidate-only status: protected CI, merge, terminal closure, independent production readback, skill projection and canonical original-owner retirement remain required.

State: CANDIDATE_PENDING_VALIDATION.
