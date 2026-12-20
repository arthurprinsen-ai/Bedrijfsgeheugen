BEGIN;
-- Empty by design. Only the independent owner can supply or withdraw proofs.
-- The Edge role cannot issue authorizations or certify its own observations.
CREATE TABLE intern.pricing_authority (
 policy_id text PRIMARY KEY, experiment_id text UNIQUE NOT NULL, deploy_id text NOT NULL,
 plan jsonb NOT NULL, approval_ref text NOT NULL CHECK(length(approval_ref)>2),
 production_ref text NOT NULL CHECK(length(production_ref)>2),
 approved_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
 revoked_at timestamptz, complete_through timestamptz
);
CREATE TABLE intern.pricing_consent (
 policy_id text REFERENCES intern.pricing_authority, subject_id text NOT NULL,
 consent_id text NOT NULL UNIQUE, session_id uuid NOT NULL UNIQUE,
 verified_at timestamptz NOT NULL, expires_at timestamptz NOT NULL, revoked_at timestamptz,
 PRIMARY KEY(policy_id,subject_id)
);
CREATE TABLE intern.pricing_observation (
 assignment_id uuid REFERENCES public.powerhouse_experiment_assignments,
 kind text CHECK(kind IN ('exposure','adviceClicks')),
 receipt uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(), observed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 page_uid uuid NOT NULL, verified_ref text UNIQUE,
 PRIMARY KEY(assignment_id,kind)
);
CREATE TABLE intern.pricing_consumption (
 policy_id text REFERENCES intern.pricing_authority, fingerprint text NOT NULL,
 consumer text NOT NULL DEFAULT 'original-growth-cro-agent', report jsonb NOT NULL,
 first_run text NOT NULL, acknowledged_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 next_run text, used_at timestamptz, decision jsonb,
 PRIMARY KEY(policy_id,fingerprint)
);
REVOKE ALL ON intern.pricing_authority,intern.pricing_consent,intern.pricing_observation,intern.pricing_consumption
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.bg_pricing_runtime_v1(p_policy text,p_action text,p_input jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 g intern.pricing_authority; c intern.pricing_consent; a public.powerhouse_experiment_assignments;
 o intern.pricing_observation; ack intern.pricing_consumption;
 t timestamptz:=clock_timestamp(); ms bigint:=floor(extract(epoch from t)*1000);
 keyset jsonb; page_id uuid; arm text; horizon bigint; snapshot jsonb; result jsonb;
BEGIN
 SELECT * INTO STRICT g FROM intern.pricing_authority WHERE policy_id=p_policy FOR SHARE;
 IF p_action='withdraw' THEN
   UPDATE intern.pricing_consent b SET revoked_at=coalesce(b.revoked_at,t) WHERE b.policy_id=p_policy
     AND b.session_id=(p_input->>'session')::uuid AND EXISTS(SELECT FROM public.bg_interacties
       WHERE sessie=b.session_id::text AND event_uid::text=p_input->>'page' AND pad='/prijzen' AND gebeurtenis='pagina');
   IF NOT FOUND THEN RAISE EXCEPTION 'missing consent'; END IF;
   RETURN jsonb_build_object('withdrawn',true);
 END IF;
 IF g.revoked_at IS NOT NULL OR t NOT BETWEEN g.approved_at AND g.expires_at
   OR g.approved_at>to_timestamp((g.plan->>'enrollmentStart')::double precision/1000)
   OR NOT EXISTS (SELECT FROM public.social_experiments WHERE experiment_id=g.experiment_id
     AND tenant_id='bedrijfsgeheugen' AND pagina='/prijzen' AND voorgesteld_door='bg-experimentcyclus'
     AND comparison_scope->>'evaluation'='controlled_only'
     AND (status='PLANNED' OR (status='INSUFFICIENT_EVIDENCE' AND p_action IN ('cohort','consume','ack'))))
   THEN RAISE EXCEPTION 'inactive'; END IF;
 keyset:=jsonb_build_object('experimentId',g.experiment_id,'policyId',p_policy,'deployId',g.deploy_id,
   'tenantId','bedrijfsgeheugen','page','/prijzen');
 IF p_action IN ('cohort','consume','ack') THEN
   IF g.plan->>'horizonMs' IS NULL OR g.plan->>'enrollmentEnd' IS NULL OR g.complete_through IS NULL OR g.complete_through>t OR
      extract(epoch from g.complete_through)*1000 < (g.plan->>'enrollmentEnd')::bigint+(g.plan->>'horizonMs')::bigint
      THEN RAISE EXCEPTION 'incomplete'; END IF;
   IF p_action='cohort' THEN
     SELECT jsonb_build_object('plan',g.plan||keyset,'count',count(*),'rows',coalesce(jsonb_agg(
       jsonb_build_object('assignment',x,'consent',b.consent_id,
       'current',b.revoked_at IS NULL AND b.expires_at>t AND b.verified_at<=x.assigned_at,
       'events',(SELECT jsonb_agg(jsonb_build_object('kind',z.kind,'receipt',z.receipt,
          'at',floor(extract(epoch from z.observed_at)*1000),'verification',z.verified_ref) ORDER BY z.kind)
          FROM intern.pricing_observation z WHERE z.assignment_id=x.assignment_id),
       'outcomes',(SELECT jsonb_agg(jsonb_build_object('id',y.outcome_id,'provider',s.bron_id,
          'at',floor(extract(epoch from y.occurred_at)*1000)) ORDER BY y.outcome_id)
          FROM public.growth_outcomes y JOIN public.bg_uitkomst_bronnen_gezien s
            ON s.outcome_id=y.outcome_id AND s.bron='calendly'
          WHERE y.attribution_root_key=b.session_id::text AND y.stage='appointment' AND y.source='calendly'
            AND y.canonical='https://www.bedrijfsgeheugen.nl/prijzen' AND y.occurred_at>=x.assigned_at
            AND y.occurred_at<x.measurement_horizon_end)
       ) ORDER BY x.assignment_id),'[]'::jsonb)) INTO result
     FROM public.powerhouse_experiment_assignments x LEFT JOIN intern.pricing_consent b
       ON b.policy_id=p_policy AND b.subject_id=x.subject_key WHERE x.experiment_key=g.experiment_id;
     RETURN result;
   END IF;
   IF p_action='consume' THEN
     IF EXISTS(SELECT FROM intern.pricing_consent b WHERE b.policy_id=p_policy AND
       (b.revoked_at IS NOT NULL OR b.expires_at<=clock_timestamp()) AND EXISTS(
         SELECT FROM public.powerhouse_experiment_assignments x WHERE x.experiment_key=g.experiment_id AND x.subject_key=b.subject_id))
       THEN RAISE EXCEPTION 'consent drift'; END IF;
     INSERT INTO intern.pricing_consumption(policy_id,fingerprint,first_run,report)
       VALUES(p_policy,p_input->>'fingerprint',p_input->>'run',p_input->'report')
     ON CONFLICT(policy_id,fingerprint) DO UPDATE SET next_run=excluded.first_run,used_at=t,decision=p_input->'decision'
       WHERE pricing_consumption.next_run IS NULL AND pricing_consumption.report=excluded.report AND pricing_consumption.first_run<>excluded.first_run
       AND pricing_consumption.acknowledged_at::date<t::date AND excluded.first_run=t::date::text AND p_input->>'previous'=pricing_consumption.first_run;
   END IF;
   SELECT * INTO ack FROM intern.pricing_consumption WHERE policy_id=p_policy AND fingerprint=p_input->>'fingerprint';
   IF NOT FOUND THEN RETURN NULL; END IF;
   RETURN to_jsonb(ack);
 END IF;
 page_id:=(p_input->>'page')::uuid;
 SELECT * INTO STRICT c FROM intern.pricing_consent WHERE policy_id=p_policy
   AND session_id=(p_input->>'session')::uuid FOR UPDATE;
 IF NOT EXISTS(SELECT FROM public.bg_interacties WHERE event_uid::text=page_id::text AND sessie=c.session_id::text
    AND pad='/prijzen' AND gebied='site' AND gebeurtenis='pagina' AND toestemming AND NOT is_robot
    AND ontvangen_op BETWEEN greatest(c.verified_at,t-interval '30 minutes') AND t)
    THEN RAISE EXCEPTION 'page receipt'; END IF;
 SELECT * INTO a FROM public.powerhouse_experiment_assignments WHERE experiment_key=g.experiment_id AND subject_key=c.subject_id;
 t:=clock_timestamp();
 ms:=floor(extract(epoch from t)*1000);
 IF g.expires_at<=t OR c.revoked_at IS NOT NULL OR t NOT BETWEEN c.verified_at AND c.expires_at OR
    p_input->>'deploy' IS DISTINCT FROM g.deploy_id OR
    (SELECT count(*) FROM public.social_experiments WHERE status IN ('PLANNED','ACTIVE') AND onderdeel IN ('site','seo','content'))<>1
    THEN RAISE EXCEPTION 'not eligible'; END IF;
 keyset:=keyset||jsonb_build_object('subjectId',c.subject_id);
 IF p_action='context' THEN RETURN g.plan||keyset; END IF;
 IF g.plan IS DISTINCT FROM p_input->'plan' OR keyset IS DISTINCT FROM p_input->'scope' THEN RAISE EXCEPTION 'scope'; END IF;
 arm:=p_input->>'arm';
 horizon:=(g.plan->>'horizonMs')::bigint;
 snapshot:=keyset||jsonb_build_object('consentId',c.consent_id,'allocationTreatment',0.5);
 IF a.assignment_id IS NULL AND p_action='open' AND ms>=(g.plan->>'enrollmentStart')::bigint
    AND ms<(g.plan->>'enrollmentEnd')::bigint THEN
   a:=public.powerhouse_assign_experiment_v1(g.experiment_id,c.subject_id,NULL,
     snapshot||jsonb_build_object('started',ms),to_timestamp((ms+horizon)::double precision/1000),p_policy,arm);
 END IF;
 SELECT * INTO STRICT a FROM public.powerhouse_experiment_assignments WHERE experiment_key=g.experiment_id AND subject_key=c.subject_id;
 IF a.assignment_id IS NULL OR a.assignment_arm IS DISTINCT FROM arm OR a.state<>'assigned'
    OR a.model_version<>p_policy OR a.measurement_horizon_end<=clock_timestamp()
    OR (a.eligibility_snapshot-'started') IS DISTINCT FROM snapshot
    OR to_timestamp(((a.eligibility_snapshot->>'started')::bigint+horizon)::double precision/1000) IS DISTINCT FROM a.measurement_horizon_end
    THEN RAISE EXCEPTION 'assignment'; END IF;
 result:=keyset||jsonb_build_object('assignmentId',a.assignment_id,'arm',arm,'assignedAt',a.eligibility_snapshot->'started',
   'horizonEnd',floor(extract(epoch from a.measurement_horizon_end)*1000),
   'activeUntil',floor(extract(epoch from least(c.expires_at,g.expires_at,t+interval '30 seconds'))*1000));
 IF p_action IN ('open','read') THEN RETURN result; END IF;
 IF p_action NOT IN ('adviceClicks','exposure') OR p_input->>'assignmentId' IS DISTINCT FROM a.assignment_id::text
    OR (p_action='adviceClicks' AND NOT EXISTS(SELECT FROM intern.pricing_observation WHERE assignment_id=a.assignment_id
       AND kind='exposure' AND receipt::text=p_input->>'exposureId'))
    THEN RAISE EXCEPTION 'event'; END IF;
 INSERT INTO intern.pricing_observation(assignment_id,kind,page_uid) VALUES(a.assignment_id,p_action,page_id) ON CONFLICT DO NOTHING;
 SELECT * INTO STRICT o FROM intern.pricing_observation WHERE assignment_id=a.assignment_id AND kind=p_action;
 RETURN result||jsonb_build_object('receipt',o.receipt,'at',floor(extract(epoch from o.observed_at)*1000));
END $$;
REVOKE ALL ON FUNCTION public.bg_pricing_runtime_v1(text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bg_pricing_runtime_v1(text,text,jsonb) TO service_role;
COMMIT;
