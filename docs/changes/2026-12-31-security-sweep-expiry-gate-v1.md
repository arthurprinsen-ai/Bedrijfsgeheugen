# Security sweep expiry gate

Extends the original daily sweep with explicit expiry and observation validity checks. Uses one reference time, preserves the existing source lineage and writer authority, and refuses source drift. No new scheduler or grant.

Regression: tests/brain-security-sweep-expiry-gate-20261231.test.mjs. Protected Supabase preview and required checks precede release. Native migration and function readback are required before recording the applied-history lock; a later natural sweep is needed for operational evidence. No claim that security findings are resolved.

The replacement explicitly reasserts the original browser-role EXECUTE revocation; no new grant. Protected source contract remains mandatory.
