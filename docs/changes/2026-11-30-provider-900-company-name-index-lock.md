# Provider 900 company-name index source-lock reconciliation

#6260 merged and migration 20261130111000/company_name_lookup_indexes_v2 was applied to production (project adhjwmvyoixzjtmiroln). Read back: migration recorded, both indexes exist, and the sampled company lookup went from 10393 ms to 25 ms using them. This change records exactly that applied identity in supabase/migration-history.lock.json. No SQL is executed or modified. Rollback: revert this commit.
