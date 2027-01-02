# Original CRO handoff intake

Parent #4900 remains OPEN. Connect only the existing bg-experimentcyclus owner to bounded original LinkedIn CRO handoff observations. Source rows that are ANALYZED or lack outcome proof remain non-terminal. Do not claim or execute experiments, change schedules or model governance, write new receipt/assignment rows, or mark revenue or improvement proven. Existing bg_bewijs observation is the only evidence path.

Verified on exact main 2027c8c04dcf9b71d1fb87e65bef6bd15ee33740: original source blob 2b6f8d3db1965f09e81fedba63afcee580c8fc31; 17 targeted tests, 7 existing owner tests and 6 code-only preview policy tests passed; read-only historical replay of 9 source rows is candidate evidence, not native runtime. No SQL, config, scheduler or paid preview change. Rollback: revert this one isolated commit using the ordinary protected path.

Acceptance still due: exact-head protected checks, production Edge source/version parity, fresh original scheduled run and bg_bewijs readback with original handoff identities; distinct verified actual treatment/control, qualified customer conversions and settled revenue before learning/outcome closure.

## CI regression follow-up (#6847)

Native replay reproduced 6 failures in the 11-test legacy consent fixture: its stripped handler lacked the real receiver helper. Inject the real helper and separate source queries; retain old assertions and add empty/error cases. All 43 targeted tests pass (13 consent fixture tests). Production readback remains pending.
