# Development ledger – native Notion contact cursor recovery

- Date: 2026-12-31
- Obligation: notion-contact-cursor-recovery-20261231-v1 (original #4219, parent #4198).
- Prior state: genuine 14:16 CET native NOTION_400 invalid start_cursor, 118 prior green runs within seven days; existing checkpoint retained.
- Recovery: exact single bounded read restart, conditional on explicitly rejected supplied cursor; only checkpoint successfully processed pages and preserve completed-cycle timestamp.
- Protection: original scheduler, existing CRM rows only, optimistic monotonic context, no sends, no direct checkpoint reset, no new authority.
- Scope: original contact pull, focused tests, existing learning and change document, this ledger.
- Verification: native red-before/green-after, existing webhook regressions, protected Required/CodeQL, exact production function readback, original scheduled contact sync and checkpoint evidence.
- Status: CANDIDATE_NOT_PRODUCTION_VERIFIED. No independent business outcome or autonomous learning claim.
