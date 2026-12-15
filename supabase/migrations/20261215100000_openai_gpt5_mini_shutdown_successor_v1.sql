-- OpenAI shut down gpt-5-mini on 2026-12-11 (recommended replacement: gpt-6.1-terra).
-- Production symptom: AI_PROVIDER_REQUEST_FAILED:404 in powerhouse-content-orchestrator,
-- powerhouse-forecast-calibrator and powerhouse-predictive-engine (bg_gezondheid = fout).
-- Same provider (OpenAI), same data categories, same use cases: only the model id moves.
-- Preview branches may legitimately omit production-only rows; the UPDATE is then a no-op.
UPDATE public.brain_ai_governance_registry
SET model_id = 'gpt-6.1-terra',
    model_revision = CASE WHEN model_revision = 'gpt-5-mini' THEN 'gpt-6.1-terra' ELSE model_revision END,
    evidence_ids = CASE
      WHEN 'OPENAI_DEPRECATION_GPT_5_MINI_20261211_SUCCESSOR_GPT_6_1_TERRA' = ANY(evidence_ids) THEN evidence_ids
      ELSE array_append(evidence_ids, 'OPENAI_DEPRECATION_GPT_5_MINI_20261211_SUCCESSOR_GPT_6_1_TERRA')
    END,
    updated_at = now()
WHERE provider = 'OpenAI'
  AND model_id = 'gpt-5-mini';
