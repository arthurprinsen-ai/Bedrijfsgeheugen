-- Match delivery evidence to the exact obligation for the shared handoff family.
-- Keep the existing key and columns for cockpit consumers.
create or replace view public.powerhouse_obligation_cockpit_v1
with (security_invoker = true)
as
with latest_operation as (
  select distinct on (correlation_id)
    correlation_id,id,operation_type,status,version,dispatch_generation,remote_ref,evidence,created_at,updated_at
  from public.brain_operations
  where correlation_id is not null
  order by correlation_id,updated_at desc,created_at desc
),
obligation_identity as (
  select obligation.*,
    case when obligation.business_entity = 'original-provider-to-learning-chain'
      then obligation.id::text
      else obligation.business_entity
    end as evidence_key
  from public.brain_obligations obligation
),
evidence_rollup as (
  select
    evidence->>'obligation_id' as obligation_key,
    count(*) as evidence_count,
    count(*) filter (where status='RED') as red_evidence_count,
    max(created_at) as latest_evidence_at,
    max(evidence->>'policy_version') filter (where nullif(evidence->>'policy_version','') is not null) as policy_version,
    max(evidence->>'skill_version') filter (where nullif(evidence->>'skill_version','') is not null) as skill_version,
    bool_or(coalesce((evidence->>'outcome_verified')::boolean,false)) as outcome_verified,
    bool_or(coalesce((evidence->>'migration_readback_verified')::boolean,false)) as migration_readback_verified,
    max(evidence->>'production_observed_sha') filter (where nullif(evidence->>'production_observed_sha','') is not null) as production_observed_sha,
    max(remote_ref) filter (where remote_ref is not null) as latest_remote_ref
  from public.brain_delivery_evidence
  where nullif(evidence->>'obligation_id','') is not null
  group by evidence->>'obligation_id'
),
reconciliation_rollup as (
  select
    o.correlation_id as obligation_key,
    count(*) as reconciliation_jobs,
    coalesce(sum(j.attempt_count),0) as retry_count,
    count(*) filter (where j.state='ESCALATED') as escalated_jobs,
    max(j.updated_at) as latest_reconciliation_at,
    max(j.reason) filter (where j.state='ESCALATED') as latest_blocker
  from public.brain_reconciliation_jobs j
  join public.brain_operations o on o.id=j.operation_id
  where o.correlation_id is not null
  group by o.correlation_id
)
select
  bo.id as obligation_id,
  bo.business_entity as obligation_key,
  coalesce(
    nullif(bo.evidence#>>'{intent,goal}',''),
    nullif(bo.evidence->>'goal',''),
    nullif(bo.evidence->>'requested_goal',''),
    bo.business_entity
  ) as requested_goal,
  bo.state as current_state,
  bo.owner,
  bo.version,
  lo.id as operation_id,
  lo.operation_type,
  lo.status as operation_status,
  lo.dispatch_generation,
  case
    when bo.business_entity = 'original-provider-to-learning-chain'
      and bo.state in ('OPEN', 'READY', 'RUNNING', 'BLOCKED')
      and lo.id is null
      then coalesce(nullif(btrim(bo.evidence->>'next_action'), ''), na.next_action)
    else na.next_action
  end as next_action,
  coalesce(rr.latest_blocker,
    case when bo.state='BLOCKED' then coalesce(bo.evidence->>'blocker','BLOCKED_WITHOUT_MACHINE_BLOCKER') end
  ) as blocker,
  coalesce(er.evidence_count,0) as evidence_count,
  coalesce(er.red_evidence_count,0) as red_evidence_count,
  er.latest_evidence_at,
  er.policy_version,
  er.skill_version,
  er.production_observed_sha,
  er.latest_remote_ref,
  coalesce(er.outcome_verified,false) as outcome_verified,
  coalesce(er.migration_readback_verified,false) as migration_readback_verified,
  coalesce(rr.reconciliation_jobs,0) as reconciliation_jobs,
  coalesce(rr.retry_count,0) as retry_count,
  coalesce(rr.escalated_jobs,0) as escalated_jobs,
  case
    when bo.state='FULFILLED' and coalesce(er.outcome_verified,false) then 'VERIFIED_OUTCOME'
    when bo.state='FULFILLED' then 'FULFILLED_WITHOUT_OUTCOME_PROOF'
    when bo.state in ('BREACHED','CANCELLED') then bo.state
    else null
  end as actual_result,
  bo.created_at,
  bo.updated_at,
  case
    when bo.state in ('FULFILLED','BREACHED','CANCELLED')
      then extract(epoch from (bo.updated_at-bo.created_at))::bigint
    else null
  end as time_to_terminal_seconds
from obligation_identity bo
left join latest_operation lo on lo.correlation_id=bo.evidence_key
left join public.powerhouse_control_plane_next_action_v1 na on na.obligation_id=bo.id
left join evidence_rollup er on er.obligation_key=bo.evidence_key
left join reconciliation_rollup rr on rr.obligation_key=bo.evidence_key;

revoke all on public.powerhouse_obligation_cockpit_v1 from public, anon, authenticated;
grant select on public.powerhouse_obligation_cockpit_v1 to service_role;
