# 2026-12-16 orchestrator writes an ok health row on success

The content orchestrator only wrote `fout` rows to `bg_gezondheid`. After the ledger fix (PR #6477) the 05:27 UTC run succeeded, but the last row stayed the 05:04 failure, so the content agent stayed red. Change: one `ok` row after a generated artifact; a failing write is logged and never fails the run. Test: `tests/brain-orchestrator-ok-health-20261216.test.mjs`.

Open: needs a deploy; the first natural run after deploy should turn the content agent green.
