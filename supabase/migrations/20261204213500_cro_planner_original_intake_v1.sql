-- Bedrijfsgeheugen protected release review. This candidate has not been applied.
-- Recognize the original CRO task in the existing planner without granting dispatch.
-- Original ticket https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900
BEGIN;

DO $check$
BEGIN
  IF md5(pg_get_viewdef('public.powerhouse_control_plane_next_action_v1'::regclass,true))
       IS DISTINCT FROM '8d5c3cb1cb3b6c90efa8fd162b00761f' THEN
    RAISE EXCEPTION 'CONTROL_PLANE_VIEW_REVIEW_BASE_CHANGED';
  END IF;
END;
$check$;

CREATE OR REPLACE VIEW public.powerhouse_control_plane_next_action_v1
WITH (security_invoker=true) AS
SELECT bo.id AS obligation_id,
    bo.business_entity AS obligation_key,
    bo.state AS obligation_state,
    bo.owner,
    bo.version AS obligation_version,
    o.id AS operation_id,
    o.operation_type,
    o.status AS operation_status,
    o.version AS operation_version,
    o.dispatch_generation,
    o.updated_at AS operation_updated_at,
        CASE
            WHEN bo.state = ANY (ARRAY['FULFILLED'::text, 'BREACHED'::text, 'CANCELLED'::text]) THEN 'NONE'::text
            WHEN bo.id = '24ebb044-1af9-40ea-ab42-ec974fbe7948'::uuid
                 AND bo.owner = 'original-agent:cro'
                 AND o.correlation_id IS DISTINCT FROM bo.business_entity THEN 'BLOCKED_REVIEW'::text
            WHEN o.id IS NULL THEN 'PLAN'::text
            WHEN o.status = 'PLANNED'::text THEN 'DISPATCH'::text
            WHEN o.status = 'DISPATCHED'::text AND COALESCE(((o.evidence -> 'execution_resilience'::text) ->> 'recovery_required'::text)::boolean, false) = false THEN 'AWAIT_OR_WATCHDOG'::text
            WHEN o.status = 'RESULT_UNKNOWN'::text AND COALESCE(((o.evidence -> 'execution_resilience'::text) ->> 'recovery_required'::text)::boolean, false) = true THEN 'RECONCILE'::text
            WHEN o.status = 'OBSERVED_SUCCEEDED'::text THEN 'VERIFY'::text
            WHEN o.status = 'VERIFIED'::text AND bo.state <> 'FULFILLED'::text THEN 'CLOSE'::text
            WHEN o.status = 'FAILED'::text THEN 'RECOVER_OR_COMPENSATE'::text
            ELSE 'BLOCKED_REVIEW'::text
        END AS next_action,
    COALESCE(o.evidence -> 'execution_resilience'::text, '{}'::jsonb) AS recovery_evidence,
    bo.evidence AS obligation_evidence,
    o.evidence AS operation_evidence
   FROM brain_obligations bo
     LEFT JOIN LATERAL ( SELECT o1.id,
            o1.capability_id,
            o1.operation_type,
            o1.idempotency_key,
            o1.payload_sha256,
            o1.change_id,
            o1.correlation_id,
            o1.status,
            o1.version,
            o1.dispatch_generation,
            o1.remote_ref,
            o1.evidence,
            o1.created_at,
            o1.updated_at
           FROM brain_operations o1
          WHERE o1.correlation_id = bo.business_entity
             OR (bo.id = '24ebb044-1af9-40ea-ab42-ec974fbe7948'::uuid
                 AND bo.owner = 'original-agent:cro'
                 AND o1.id = 'a0807c7b-b7d6-43e2-b934-7b18024a407a'::uuid
                 AND o1.correlation_id = 'innovation-delivery:' || bo.business_entity
                 AND o1.operation_type = 'INNOVATION_INTAKE'
                 AND o1.capability_id = 'agent:agent-growth-market'
                 AND o1.change_id = bo.change_id
                 AND o1.payload_sha256 = bo.payload_sha256
                 AND o1.evidence#>>'{original_owner_decision,original_owner}' = o1.capability_id
                 AND o1.evidence#>>'{original_owner_decision,source_revision}' = bo.evidence->>'source_revision')
          ORDER BY (o1.correlation_id = bo.business_entity) DESC, o1.updated_at DESC, o1.created_at DESC
         LIMIT 1) o ON true;

REVOKE ALL ON public.powerhouse_control_plane_next_action_v1 FROM PUBLIC, anon, authenticated;

COMMIT;
