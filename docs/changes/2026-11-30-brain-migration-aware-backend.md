# BRAIN backend migration-aware test population

Run 46425981896 failed 21 historical-lock assertions across 17 exact regression files despite Required Test passing. Reuse the existing protected Supabase PR migration source-admission driver for these historical checks. Every other backend test still sees the complete candidate. The existing native preview, original lock, protected checks and handoff remain unchanged. No database or provider write is authorized by the helper.

Evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46425981896

Candidate only; production verification pending.
