# Provider 898 data-spine source-lock reconciliation

#5466 merged and its migration 20261130063000/original_data_spine_decision_source_priority_v1 was applied to production (project adhjwmvyoixzjtmiroln). Read back: migration recorded, function contains the data-spine-watchdog guard. This change records exactly that applied identity in supabase/migration-history.lock.json. No SQL is executed or modified. With it the migration lock tests pass again (239 of 239 locally; 21 failed on main without it).

Rule: after a migration PR merges, add the applied identity to the lock before merging the next migration PR. Rollback: revert this commit.
