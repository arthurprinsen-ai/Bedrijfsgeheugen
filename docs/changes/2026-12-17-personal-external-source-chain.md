# Personal LinkedIn: external-source class wired end to end (17 December 2026)

Obligation: `linkedin-personal|external-source-class|end-to-end-wiring|v1`.

Problem: the class approved on 16 December could be produced but not published. Four code checks and two database triggers did not know it.

Change: the editorial contract, the orchestrator final-copy check, the independent reviewer and both publication triggers now recognise the class. The independent final review of the exact text stays mandatory; lived-experience claims stay forbidden; other classes are unchanged. The writing instruction now asks for an explicit own stance ("Ik vind" / "Ik kies").

Tests: `tests/brain-personal-external-source-chain-20261217.test.mjs`; the trigger patch was run against a local Postgres 16 with stub tables (blocked without review, allowed with review, blocked after a text change).
