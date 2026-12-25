-- The first English expertise source (25 December 2026) was stored as JSON text.
-- Code now reads and writes objects (#6619), but the publication ledger trigger reads
-- this row in SQL, sees no evidence and refuses to record a post LinkedIn accepted.
-- Lossless unwrap of this one row. No gate, status, text or claim changes.
update public.powerhouse_content_recommendations
set evidence = (evidence #>> '{}')::jsonb,
    updated_at = now()
where dedupe_key = 'expertise-en:2026-12-25'
  and target_channel = 'linkedin_personal'
  and jsonb_typeof(evidence) = 'string'
  and pg_input_is_valid(evidence #>> '{}', 'jsonb')
  and left(ltrim(evidence #>> '{}'), 1) = '{';
