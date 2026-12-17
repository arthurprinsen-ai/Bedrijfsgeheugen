# Rollback: CRO winner handoffs

Migration 20261217100000 (#6527) was merged but the Supabase production run never started, so main failed lock parity and blocked other pull requests. The change is rolled back; production was never altered.

Open: reapply the same view change once the provider run for main works again.
