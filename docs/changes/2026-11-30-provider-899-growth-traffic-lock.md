# Provider 899 growth-traffic source-lock reconciliation

#5029 merged and migration 20261130063100/growth_traffic_quality_v1 was applied to production (project adhjwmvyoixzjtmiroln). Read back: migration recorded, both views exist, service_role may select, anon may not. This change records exactly that applied identity in supabase/migration-history.lock.json. No SQL is executed or modified. Rollback: revert this commit.
