# Gmail source provider readback — 26 december 2026

Fingerprint: `powerhouse|evidence-source|gmail-only-manual-readback|20261226-v1`. Type: RECOVERY. Incident: #4198.

Baseline: gmail evidence stale since 25 November; all observations were manual. Fix: bounded read in the existing reply loop, recorded only after a provider answer. Regression: `tests/brain-gmail-source-provider-readback-20261226.test.mjs`. Production effect not yet proven; review 2 January 2027.
