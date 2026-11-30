# Provider 901 forecast-fence source-lock reconciliation

#6259 merged and migration 20261130111124/forecast_resolution_temporal_fence_v1 was applied to production (project adhjwmvyoixzjtmiroln). Read back: migration recorded, the view requires outcomes strictly after forecast creation, anon may not select, service_role may. This change records exactly that applied identity in supabase/migration-history.lock.json. No SQL is executed or modified. Rollback: revert this commit.
