# Lock row for the existing canonical calendar rollover

- Fingerprint: engineering|migration-lock|calendar-rollover|20270101-v1
- Parent: #4198; original calendar #6784; lock obligation engineering|migration-lock|canonical-content-calendar-rollover|20270101-v1.
- Signal: provider readback at 2027-01-01T00:30:10.602487Z confirmed 970 unique version/name pairs; source lock contained 969. #6785 required preflight failed on missing source identity.
- Change: one row appended and provider UTC capture time advanced by the official planner; no SQL or runtime change.
- Regression: 33 original migration lock, history, inventory and parity test files; 120/120 passed in Node v24.22.2.
- Scope: source/provider parity only; no autonomous learning or new scheduled outcome claimed.
