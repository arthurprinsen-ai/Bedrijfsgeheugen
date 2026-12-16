# 2026-12-16 lock lines for the agent collaboration migrations

Follow-up to PR #6483. Readback first: `schema_migrations` contains 20261216080000 and 20261216081000, anon and authenticated have no execute on `bg_gezondheid_meten()` or select on the registry view, service_role has both, and the customer agent now shows 2 owner components. Change: two lock lines, test requires them. No runtime code.

Open: the customer agent is honestly red because `powerhouse-original-handoff-ack` stays failing until applied learning is independently proven.

Verification note (16 dec, 08:50): the first Supabase Preview run on this PR failed on a provider-side duplicate key (`schema_migrations_pkey`, 20260929134317) that is unrelated to these two lock lines; the Supabase bot reported all preview tasks green afterwards. This note records that so the stale check is traceable.
