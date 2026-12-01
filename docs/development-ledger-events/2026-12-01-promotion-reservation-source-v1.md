# Promotion reservation production source preparation

Native read-only Supabase catalog: delivery_control absent, 902 provider migrations, last 20261130184000; existing writer_control lease remains canonical. Extract exact existing reservation protocol only, excluding duplicate staging writer lease. Add fresh-schema guard, deny runtime ACLs for anon/authenticated/service_role, enable RLS without policies, preserve security-invoker semantics. Add isolated PG17 transactional replay before historical replay; verify no duplicate lease, durable prewrite audit and denial of unsafe release, roll back fixtures. Local source and shell validation only; native SQL replay pending. Source SHA256: 0b81a8ddf0aea0fef18f24be15899ba9971078d27a85a4ad42d2df308d2da493. No migration file, provider apply, production grant or new scheduler; existing history lock untouched. Official CLI is absent in Composio workbench. Protected candidate review, exact source replay, official CLI migration creation and hosted preview required before applying.

State: SOURCE_CANDIDATE_PENDING_NATIVE_REPLAY.

The protected admission check rejected the initial SQL file path. The source now uses `tools/delivery/promotion-reservation-production-source.sql`, classified by the existing backend policy. The reviewed SQL bytes and SHA256 are identical.
