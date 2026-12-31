# Lock row for the existing security sweep expiry gate

- Fingerprint: engineering|migration-lock|security-expiry|20261231-v1
- Parent: #4198; existing lock obligation engineering|migration-lock|security-sweep|20261226-v1.
- Signal: provider readback confirmed version 20261231154500 with exact name; absent from source lock.
- Change: one row appended, no SQL or runtime change.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs, tests/brain-migration-lock-append-planner-20261228.test.mjs.
- Scope: source/provider parity only; no autonomous learning or new scheduled outcome claimed.
