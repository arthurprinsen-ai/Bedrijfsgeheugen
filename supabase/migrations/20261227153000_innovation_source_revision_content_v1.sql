-- The daily self-evolution run fails since the nightly writer works again: it moved
-- evidence.source_revision for 12 of 15 innovation candidates, because that revision
-- was candidate.updated_at. Their reviewed content did not change, yet every existing
-- review and decision stopped matching (PRIOR_REVIEW_CONFLICT, NOT_SOURCE_BOUND).
-- Same function, job, grants and review checks. Only the meaning of a new revision
-- changes: reviewed content changed, instead of the row was touched.
CREATE OR REPLACE FUNCTION public.powerhouse_run_self_improvement_layer_v1(p_run_date date DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_control jsonb;
  v_company_snapshot jsonb;
  v_company_cycle jsonb;
  v_result jsonb;
  v_candidates_created integer := 0;
  v_handoffs_changed integer := 0;
  v_handoffs_expected integer := 0;
  v_handoffs_verified integer := 0;
  v_intake_expected integer := 0;
  v_intake_proven integer := 0;
  v_consumer_proven integer := 0;
  v_unclaimed integer := 0;
  v_stale_unclaimed integer := 0;
  v_outcomes_verified integer := 0;
  v_owner_work jsonb := '[]'::jsonb;
  v_intake_row record;
begin
  -- Only verified, regression-protected *source facts* qualify. A learning
  -- record is not proof that a new optimization is valuable or safe.
  with eligible as materialized (
    select
      'quality-learning-v1:' || l.source_key as candidate_key,
      l.source_key as quality_fingerprint,
      l.component_id, l.owner_agent, l.observed_at,
      q.production_evidence_ref, q.regression_guard_ref
    from public.powerhouse_learning_compiler_queue_v1 l
    join public.powerhouse_quality_events q on
      l.source_type = 'quality_event' and q.fingerprint = l.source_key
    where l.compiler_state = 'READY'
      and l.verified_evidence is true
      and l.regression_proven is true
      and l.material is true
      and nullif(btrim(l.source_key), '') is not null
      and nullif(btrim(l.component_id), '') is not null
      and nullif(btrim(q.production_evidence_ref), '') is not null
      and nullif(btrim(q.regression_guard_ref), '') is not null
      and not exists (
        select 1 from public.powerhouse_optimization_candidate_v1 c
        where c.source_key = 'quality-learning-v1:' || l.source_key
      )
    order by l.observed_at desc, l.source_key
    limit 3
  )
  insert into public.powerhouse_optimization_candidate_v1 (
    source_key, component_id, owner_agent, opportunity_type,
    baseline, expected_impact, confidence, safety_class,
    proposed_action, rollback_plan, status, production_authority,
    learning_fingerprint, tenant_id
  )
  select
    e.candidate_key, e.component_id, e.owner_agent,
    'verified_learning_followup',
    jsonb_build_object(
      'source_kind', 'quality_event',
      'quality_fingerprint', e.quality_fingerprint,
      'observed_at', e.observed_at,
      'source_production_evidence_ref', e.production_evidence_ref,
      'source_regression_guard_ref', e.regression_guard_ref,
      'measured_improvement', null
    ),
    jsonb_build_object(
      'hypothesis', 'Assess whether verified prevention can improve the next comparable change',
      'predicted_value_eur', null,
      'predicted_latency_reduction_ms', null,
      'causal_effect_verified', false
    ),
    0, 'review_required',
    jsonb_build_object(
      'kind', 'bounded_learning_followup',
      'source_quality_fingerprint', e.quality_fingerprint,
      'next_step', 'Design baseline, alternative, representative evaluation and guardrails',
      'regression_proven', false,
      'human_review_required', true,
      'provider_dispatch_authorized', false,
      'direct_production_mutation', false
    ),
    jsonb_build_object('required', true, 'route', 'existing_protected_delivery'),
    'candidate', 'BG169', e.quality_fingerprint, 'canonical'
  from eligible e
  on conflict (source_key) do nothing;

  get diagnostics v_candidates_created = row_count;

  -- SAME original daily writer: no parallel executor, job, table or sender.
  -- The intent ACK is atomic with source discovery and remains OPEN until an
  -- independently verified protected release, application, effect and learning.
  with source_candidates as materialized (
    select c.candidate_id,c.source_key,c.component_id,c.owner_agent,c.tenant_id,
           c.status,c.updated_at,
           encode(sha256(convert_to(jsonb_build_object(
             'proposed_action',c.proposed_action,'rollback_plan',c.rollback_plan,
             'safety_class',c.safety_class,'owner_agent',c.owner_agent)::text,'UTF8')),'hex') as content_sha256
    from public.powerhouse_optimization_candidate_v1 c
    where c.tenant_id='canonical'
  )
  insert into public.brain_obligations (
    obligation_type,capability_id,business_entity,business_period,business_timezone,
    payload_sha256,change_id,owner,state,evidence,created_at,updated_at
  )
  select 'INNOVATION_DELIVERY','powerhouse-self-improvement-layer-v1',
         c.candidate_id::text,'continuous','Europe/Amsterdam',
         encode(sha256(convert_to(c.source_key || '|' || c.candidate_id::text ||
           '|' || c.updated_at::text,'UTF8')),'hex'),
         c.source_key,'original-agent:' || c.owner_agent,'OPEN',
         jsonb_build_object(
           'source','public.powerhouse_optimization_candidate_v1',
           'source_key',c.source_key,
           'candidate_id',c.candidate_id,
           'component_id',c.component_id,
           'tenant_id',c.tenant_id,
           'source_revision',c.updated_at,
           'source_content_sha256',c.content_sha256,
           'owner_agent',c.owner_agent,
           'original_candidate_status',c.status,
           'correlation_id','innovation-delivery:' || c.candidate_id::text,
           'handoff_state','OPEN_UNTIL_CONSUMER_ACK',
           'original_authority','powerhouse-self-improvement-layer-v1',
           'next_action','Existing owner must evaluate a reversible change via protected CI/CD, verify exact production SHA and independent effect, then record next natural agent application and ONE BRAIN learning ACK.',
           'terminal_proof_required',true,
           'approval_or_release_inferred',false,
           'customer_value_inferred',false
         ),
         now(),now()
  from source_candidates c
  on conflict (obligation_type,capability_id,business_entity,business_period,business_timezone)
  do update set
    -- payload_sha256 and change_id are immutable creation identity
    -- (brain_guard_obligation_identity). A changed source is a new
    -- evidence.source_revision, never a new identity.
    owner=excluded.owner,
    -- candidate.updated_at also moves when only status, notes or measurements
    -- change. The revision an agent reviewed stays valid while the reviewed
    -- content is identical; any content change still makes a new revision.
    evidence=public.brain_obligations.evidence || excluded.evidence ||
      case when public.brain_obligations.evidence->>'source_content_sha256'
              = excluded.evidence->>'source_content_sha256'
        then jsonb_build_object('source_revision',
          public.brain_obligations.evidence->'source_revision')
        else jsonb_build_object('previous_source_revision',
          public.brain_obligations.evidence->>'source_revision') end,
    updated_at=now(),
    version=public.brain_obligations.version+1
  where public.brain_obligations.state not in ('FULFILLED','CANCELLED','BREACHED')
    and (
      public.brain_obligations.evidence->>'source_content_sha256'
        is distinct from excluded.evidence->>'source_content_sha256'
      or public.brain_obligations.evidence->>'original_candidate_status'
        is distinct from excluded.evidence->>'original_candidate_status'
      or public.brain_obligations.owner is distinct from excluded.owner
    );
  get diagnostics v_handoffs_changed = row_count;

  select count(*) into v_handoffs_expected
    from public.powerhouse_optimization_candidate_v1
    where tenant_id='canonical';
  select count(*) into v_handoffs_verified
    from public.powerhouse_optimization_candidate_v1 c
    join public.brain_obligations b
      on b.obligation_type='INNOVATION_DELIVERY'
     and b.capability_id='powerhouse-self-improvement-layer-v1'
     and b.business_entity=c.candidate_id::text
     and b.business_period='continuous'
     and b.business_timezone='Europe/Amsterdam'
     and b.change_id=c.source_key
     and b.owner='original-agent:' || c.owner_agent
    where c.tenant_id='canonical';

  -- If consumer handoff is missing the existing daily job must fail visibly.
  -- Fail the transaction, not the durable scheduler; never claim false-green.
  if v_handoffs_expected <> v_handoffs_verified then
    raise exception 'INNOVATION_HANDOFF_INCOMPLETE: expected %, readback %',
      v_handoffs_expected,v_handoffs_verified;
  end if;


  -- ORIGINAL Brain universal operations and original registered agents:
  -- a PLANNED operation is a durable intake intent, never consumer execution.
  -- Stable per source revision: replay never duplicates operations or bypasses review.
  for v_intake_row in
    select c.candidate_id,c.source_key,c.owner_agent,b.payload_sha256
    from public.powerhouse_optimization_candidate_v1 c
    join public.brain_obligations b
      on b.obligation_type='INNOVATION_DELIVERY'
     and b.capability_id='powerhouse-self-improvement-layer-v1'
     and b.business_entity=c.candidate_id::text
     and b.change_id=c.source_key
    where c.tenant_id='canonical'
    order by c.created_at,c.candidate_id
  loop
    if v_intake_row.owner_agent not in ('engineering','cro') then
      raise exception 'INNOVATION_ORIGINAL_OWNER_UNMAPPED: %',v_intake_row.owner_agent;
    end if;
    perform public.brain_create_operation(
      case when v_intake_row.owner_agent='cro'
           then 'agent:agent-growth-market'
           else 'agent:agent-integration-engineer' end,
      'INNOVATION_INTAKE',
      'innovation-delivery:' || v_intake_row.candidate_id::text ||
        ':' || left(v_intake_row.payload_sha256,16),
      v_intake_row.payload_sha256,
      v_intake_row.source_key,
      'innovation-delivery:' || v_intake_row.candidate_id::text
    );
  end loop;

  -- An operation is NOT a consumer ACK unless the original agent later writes
  -- a VERIFIED receipt with independent remote readback, exact source revision,
  -- matching registered agent, and unchanged candidate correlation.
  with original_intake as materialized (
    select c.candidate_id,c.source_key,c.component_id,c.owner_agent,
           c.created_at,b.payload_sha256,
           b.evidence->>'source_revision' source_revision,
           case when c.owner_agent='cro' then 'agent:agent-growth-market'
                when c.owner_agent='engineering' then 'agent:agent-integration-engineer'
                else null end original_agent_id,
           o.status operation_status,o.remote_ref,o.evidence operation_evidence
    from public.powerhouse_optimization_candidate_v1 c
    join public.brain_obligations b
      on b.obligation_type='INNOVATION_DELIVERY'
     and b.capability_id='powerhouse-self-improvement-layer-v1'
     and b.business_entity=c.candidate_id::text
     and b.change_id=c.source_key
    left join lateral (
      select op.*
      from public.brain_operations op
      where op.operation_type='INNOVATION_INTAKE'
        and op.capability_id=
          case when c.owner_agent='cro' then 'agent:agent-growth-market'
               when c.owner_agent='engineering' then 'agent:agent-integration-engineer'
               else 'agent:agent-reliability' end
        and op.idempotency_key='innovation-delivery:'||c.candidate_id::text||
          ':'||left(b.payload_sha256,16)
        and op.payload_sha256=b.payload_sha256
        and op.change_id=c.source_key
        and op.correlation_id='innovation-delivery:'||c.candidate_id::text
      order by op.created_at desc limit 1
    ) o on true
    where c.tenant_id='canonical'
  ), intake_proof as (
    select *,
      operation_status='VERIFIED'
        and nullif(btrim(remote_ref),'') is not null
        and operation_evidence->>'consumer_owner'=original_agent_id
        and operation_evidence->>'source_revision'=source_revision
        and operation_evidence->>'independent_consumer_readback'='true'
        as verified_ack
    from original_intake
  )
  select
    count(*)::integer,
    count(*) filter (where operation_status is not null)::integer,
    count(*) filter (where verified_ack is true)::integer,
    count(*) filter (where verified_ack is not true)::integer,
    count(*) filter (where verified_ack is not true
                     and created_at < now() - interval '24 hours')::integer,
    coalesce(jsonb_agg(jsonb_build_object(
      'candidate_id',candidate_id,
      'component_id',component_id,
      'original_owner',original_agent_id,
      'intake_status',coalesce(operation_status,'MISSING'),
      'consumer_ack_verified',coalesce(verified_ack,false),
      'age_days',floor(extract(epoch from now()-created_at)/86400),
      'next_action',case when verified_ack is true
        then 'Verify original protected release, independent observed effect, and learning'
        else 'Original agent: claim and evaluate candidate with source-bound evidence; retain review and protected delivery gates' end
    ) order by created_at,candidate_id),'[]'::jsonb)
  into v_intake_expected,v_intake_proven,v_consumer_proven,
       v_unclaimed,v_stale_unclaimed,v_owner_work
  from intake_proof;

  if v_intake_expected <> v_intake_proven
     or v_intake_expected <> v_handoffs_expected then
    raise exception 'INNOVATION_INTAKE_MISSING: source %, registered %',
      v_intake_expected,v_intake_proven;
  end if;

  select count(*)::integer into v_outcomes_verified
    from public.powerhouse_optimization_closure_truth_v1
    where observed_cycle_verified is true
      and tenant_id='canonical';



  -- Keep the canonical v1 daily observer and its authoritative snapshots.
  select to_jsonb(s) into v_control
    from public.powerhouse_self_improvement_control_v1 s;
  select jsonb_build_object(
    'companies',(select count(*) from public.powerhouse_compound_intelligence_v1),
    'learning_companies',(select count(*) from public.powerhouse_compound_intelligence_v1 where verified_outcomes>0),
    'verified_outcomes',(select coalesce(sum(verified_outcomes),0) from public.powerhouse_compound_intelligence_v1),
    'graph_nodes',(select count(*) from public.powerhouse_company_graph_nodes_v1),
    'graph_edges',(select count(*) from public.powerhouse_company_graph_edges_v1),
    'truth','read_current_canonical_projections_no_duplicate_company_cycle'
  ) into v_company_snapshot;


  -- SAME original daily writer (#107); one original event key per local day.
  -- This function is observation-only: never relaunch outreach or provider actions.
  begin
    v_company_cycle:=public.powerhouse_run_company_intelligence_os_v1(p_run_date);
  exception when others then
    v_company_cycle:=jsonb_build_object(
      'status','ORIGINAL_COMPANY_OBSERVER_FAILED',
      'error_code',SQLSTATE,
      'error_message',left(SQLERRM,180),
      'provider_dispatch_invoked',false);
  end;
  v_company_snapshot:=coalesce(v_company_snapshot,'{}'::jsonb) ||
    jsonb_build_object('original_company_os_daily',
      jsonb_build_object(
        'contract','company-intelligence-os.v1',
        'dedupe_key','company-intelligence-os:'||p_run_date::text,
        'source_status',coalesce(v_company_cycle#>>'{canonical_execution,status}',
          v_company_cycle->>'status','NO_SOURCE'),
        'original_source_event_id',v_company_cycle#>>'{canonical_execution,source_event_id}',
        'observer_only_no_external_send',true,
        'independent_customer_financial_effect_proven',false,
        'error_code',v_company_cycle->>'error_code'));
  v_result := jsonb_build_object(
    'contract','powerhouse-self-improvement-layer.v1',
    'run_date',p_run_date,
    'company_intelligence_snapshot',coalesce(v_company_snapshot,'{}'::jsonb),
    'self_improvement_control',coalesce(v_control,'{}'::jsonb),
    'innovation_delivery_handoff',jsonb_build_object(
      'expected_original_candidates',v_handoffs_expected,
      'producer_intents_readback',v_handoffs_verified,
      'registered_or_updated_this_run',v_handoffs_changed,
      'handoff_state','OPEN_UNTIL_CONSUMER_ACK',
      'verified_implementation_claim',false,
      'new_scheduler',false,
      'consumer','original ONE BRAIN/Heartbeat and existing protected delivery'
    ),
    'innovation_original_agent_intake',jsonb_build_object(
      'original_owners','existing agent-integration-engineer and agent-growth-market',
      'candidate_total',v_intake_expected,
      'durable_planned_intakes_readback',v_intake_proven,
      'consumer_acks_independently_verified',v_consumer_proven,
      'unclaimed',v_unclaimed,
      'older_than_24h_unclaimed',v_stale_unclaimed,
      'observed_cycles_verified',v_outcomes_verified,
      'health',case
         when v_intake_expected=0 then 'NO_SOURCE_CANDIDATES'
         when v_stale_unclaimed>0 then 'RECOVERY_DUE'
         when v_unclaimed>0 then 'CONSUMER_ACK_PENDING'
         when v_outcomes_verified < v_intake_expected then 'OUTCOME_PROOF_PENDING'
         else 'INDEPENDENTLY_VERIFIED' end,
      'original_agent_next_actions',v_owner_work,
      'planned_intake_is_not_execution',true,
      'zero_sources_never_green',true,
      'new_scheduler',false,
      'new_queue_or_registry',false
    ),
    'learning_to_candidate',jsonb_build_object(
      'created',v_candidates_created,
      'max_new_per_cycle',3,
      'source','public.powerhouse_learning_compiler_queue_v1',
      'destination','public.powerhouse_optimization_candidate_v1',
      'approval','REVIEW_REQUIRED',
      'provider_dispatch',false,
      'realized_outcome_claim',false
    ),
    'company_intelligence_authority','public.powerhouse_run_company_intelligence_os_v1(date)',
    'autonomous_improvement_authority','public.powerhouse_autonomous_improvement_cron_v1()',
    'protected_delivery_reused',true,
    'duplicate_orchestration',false,
    'uncontrolled_self_modification',false,
    'executed_at',now()
  );

  insert into public.powerhouse_runtime_events(
    dedupe_key,event_type,source,subject_key,occurred_at,evidence,
    context,state,data_quality,confidence
  ) values (
    'self-improvement-layer:'||p_run_date::text,
    'self_improvement_cycle','powerhouse-self-improvement-layer.v1',
    'powerhouse-self-improvement',now(),v_result,
    jsonb_build_object('no_parallel_learning_store',true,
      'protected_delivery_reused',true,'duplicate_orchestration',false,
      'uncontrolled_self_modification',false,
      'candidate_only',true,'requires_independent_outcome_evidence',true),
    case when v_company_cycle ? 'error_code'
      or v_company_cycle#>>'{canonical_execution,status}' is distinct from 'ORIGINAL_COMMERCIAL_EVENT_OBSERVED'
      or v_intake_expected=0 or v_unclaimed>0 or v_outcomes_verified<v_intake_expected
      then 'observed' else 'actioned' end,
    case when v_company_cycle ? 'error_code' then 'ORIGINAL_COMPANY_OS_ERROR'
         when v_company_cycle#>>'{canonical_execution,status}' is distinct from 'ORIGINAL_COMMERCIAL_EVENT_OBSERVED'
           then 'COMPANY_OS_SOURCE_RECEIPT_DUE'
         when v_intake_expected=0 then 'NO_SOURCE_CANDIDATES'
         when v_unclaimed>0 or v_outcomes_verified<v_intake_expected
           then 'OWNER_HANDOFF_PENDING' else 'VERIFIED' end,1
  )
  on conflict(dedupe_key) do update set
    occurred_at=excluded.occurred_at,
    evidence=excluded.evidence,
    context=excluded.context,
    state=excluded.state,
    data_quality=excluded.data_quality,
    confidence=excluded.confidence,
    updated_at=now();

  return v_result;
end;
$function$;

REVOKE ALL ON FUNCTION public.powerhouse_run_self_improvement_layer_v1(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_run_self_improvement_layer_v1(date) TO service_role;

-- One-time repair. The pins are the content hashes for which the stored review digests
-- were recomputed and matched on 27 December 2026. A candidate whose content changed
-- since then matches no pin, gets no repair and stays blocked for a new review.
with pinned(content_sha256) as (values
  ('7748572527b656261728ce3bf7982c8482506cc1f6fbebe1f13fdbfcd78a967c'),
  ('be048347f6aebad6ca394a8c894a3c3b9bd661eed772f44f20f4a8441869ef51'),
  ('54be8f7808779314f4496992e0ccc9664c358e9519d0ec801e1355d234bfb9ad'),
  ('a47f4e1b54fa5c9b1cb1a9842992a0207b552e27a52a86bc3c977ddd722a9ea5'),
  ('45869179d45a25f3a92fd803d0410b1514ce69c18f4687ff9fa9be596ab10499'),
  ('7b9cb7d2327a6f2107aadff6c89c2f9d8f998f291cdf777b3bf93bf1c940d69e'),
  ('085c4f3fd66cf1a1c632c57e48206f7e3f0ea9443e597719071b79b3cb93b283'),
  ('50051b26309616768f203b127532b815bfc2f773b8cb10728d28793fb4995383'),
  ('42b033846fa97c72523320aa3003207bb92e4d5de93f0f4c5245062bf9b9bd21'),
  ('f136023bbcd2a7eb4d003e694db9c7335a22173eee08bba4e574c09328a07b36'),
  ('4b9abe4c09c93f69bb4071fd1f017917f1d6e1dfda76c85d36a84a55af37723e'),
  ('247068135baa22f3facb27bf67917450ccbb6a659a9b8d2e7526ed2f27a8b117'),
  ('6b883d1da1271b0f53060a33b4af658b8588fadf45cfe7f1f632e8a649a9282c'),
  ('5b5ed116f7c4493f4d2d7f8b50b8f2f75d06f8a9567722e7f3ca5213029b74fc'),
  ('97f50cede3c3b7d23c75281e4bb661dc931a8bc47aee1a49c581458e659e85de')
), current_source as (
  select c.candidate_id,c.source_key,
         encode(sha256(convert_to(jsonb_build_object(
             'proposed_action',c.proposed_action,'rollback_plan',c.rollback_plan,
             'safety_class',c.safety_class,'owner_agent',c.owner_agent)::text,'UTF8')),'hex') as content_sha256
  from public.powerhouse_optimization_candidate_v1 c
  where c.tenant_id='canonical'
), reviewed as (
  select s.candidate_id,s.source_key,s.content_sha256,o.payload_sha256,
         o.evidence#>>'{original_agent_pre_review,source_revision}' as reviewed_revision
  from current_source s
  join pinned p using (content_sha256)
  join public.brain_operations o
    on o.operation_type='INNOVATION_INTAKE'
   and o.correlation_id='innovation-delivery:'||s.candidate_id::text
   and o.change_id=s.source_key
   and o.evidence#>>'{original_agent_pre_review,source_sha256}'=o.payload_sha256
)
update public.brain_obligations b
set evidence=b.evidence || jsonb_build_object(
      'source_revision',r.reviewed_revision,
      'source_content_sha256',r.content_sha256)
      || case when b.evidence->>'source_revision'=r.reviewed_revision then '{}'::jsonb
         else jsonb_build_object('source_revision_repair',jsonb_build_object(
           'contract','innovation-source-revision-content-bound-v1',
           'replaced_revision',b.evidence->>'source_revision',
           'repaired_at',now())) end,
    version=b.version+1,
    updated_at=now()
from reviewed r
where b.obligation_type='INNOVATION_DELIVERY'
  and b.capability_id='powerhouse-self-improvement-layer-v1'
  and b.business_entity=r.candidate_id::text
  and b.change_id=r.source_key
  and b.payload_sha256=r.payload_sha256
  and b.state not in ('FULFILLED','CANCELLED','BREACHED')
  and r.reviewed_revision in (b.evidence->>'source_revision',b.evidence->>'previous_source_revision');
