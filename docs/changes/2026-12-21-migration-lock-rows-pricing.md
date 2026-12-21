# Lock rows for four applied migrations of 20 December 2026

- Signal: required check "Enforce Supabase migration lock parity before merge" red on every pull request (4 local-only executable scripts).
- Production readback 21 December 2026 (supabase_migrations.schema_migrations): 20261220110000 cro_consent_receipt_proposal_floor_v1, 20261220110100 reviewed_reservation, 20261220110200 cro_controlled_proposal_guard, 20261220120000 controlled_pricing_runtime are applied.
- Change: append exactly these four identities to `supabase/migration-history.lock.json`. No SQL replayed, no existing row changed.
- Regression: existing migration-lock tests (58 pass locally).
