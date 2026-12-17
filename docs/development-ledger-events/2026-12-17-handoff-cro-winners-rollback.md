# 2026-12-17 - Rollback of #6527

- Migration 20261217100000 (#6527) was merged but the Supabase production run never started, so main failed lock parity and blocked other pull requests. The change is rolled back; production was never altered.
