-- Improvement candidates had an intake but no step that records a result: on 2 January 2027
-- 15 rows existed, 0 with measured_outcome. This is the one recording step. It writes only the
-- existing candidate table, schedules nothing, approves nothing and never changes the reviewed
-- content (proposed_action, rollback_plan, owner, safety class), so source revisions stay valid.
create or replace function public.powerhouse_record_optimization_outcome_v1(
  p_candidate_id uuid,
  p_expected_updated_at timestamptz,
  p_status text,
  p_measured_outcome jsonb,
  p_outcome_evidence jsonb,
  p_note text
) returns public.powerhouse_optimization_candidate_v1
language plpgsql
security invoker
set search_path to 'pg_catalog','public'
as $function$
declare
  c public.powerhouse_optimization_candidate_v1;
  k text;
begin
  if p_status is null or p_status not in ('measuring','kept','rejected','rolled_back') then
    raise exception 'OUTCOME_STATUS_INVALID';
  end if;
  if jsonb_typeof(p_measured_outcome) is distinct from 'object'
     or jsonb_typeof(p_outcome_evidence) is distinct from 'object' then
    raise exception 'OUTCOME_OBJECT_REQUIRED';
  end if;
  foreach k in array array['metric','baseline','observed','decision','not_claimed'] loop
    if nullif(btrim(p_measured_outcome->>k),'') is null then
      raise exception 'OUTCOME_FIELD_REQUIRED:%',k;
    end if;
  end loop;
  foreach k in array array['source','method','measured_by'] loop
    if nullif(btrim(p_outcome_evidence->>k),'') is null then
      raise exception 'OUTCOME_EVIDENCE_REQUIRED:%',k;
    end if;
  end loop;
  if jsonb_typeof(p_measured_outcome->'sample_size') is distinct from 'number' then
    raise exception 'OUTCOME_SAMPLE_SIZE_REQUIRED';
  end if;
  -- Fewer than 30 observations is no proof that a change works.
  if p_status='kept' and (p_measured_outcome->>'sample_size')::numeric < 30 then
    raise exception 'OUTCOME_SAMPLE_TOO_SMALL_TO_KEEP';
  end if;
  -- Approval belongs to a person and has its own receipt.
  if (p_measured_outcome || p_outcome_evidence) ?| array['human_approved','approved_by','review_proven'] then
    raise exception 'OUTCOME_CANNOT_CLAIM_APPROVAL';
  end if;
  if nullif(btrim(p_note),'') is null then
    raise exception 'OUTCOME_NOTE_REQUIRED';
  end if;

  select * into c from public.powerhouse_optimization_candidate_v1
    where candidate_id=p_candidate_id for update;
  if not found then raise exception 'CANDIDATE_NOT_FOUND'; end if;
  if c.updated_at is distinct from p_expected_updated_at then
    raise exception 'CANDIDATE_VERSION_CONFLICT';
  end if;
  -- A final decision is not reopened. Only a missing result may still be added to it.
  if c.status in ('kept','rejected','rolled_back')
     and (c.status<>p_status or coalesce(c.measured_outcome,'{}'::jsonb)<>'{}'::jsonb) then
    raise exception 'CANDIDATE_ALREADY_DECIDED:%',c.status;
  end if;

  update public.powerhouse_optimization_candidate_v1
     set status=p_status,
         measured_outcome=p_measured_outcome || jsonb_build_object('measured_at',now()),
         outcome_evidence=p_outcome_evidence,
         notes=concat_ws(E'\n',nullif(c.notes,''),p_note),
         updated_at=now()
   where candidate_id=p_candidate_id
   returning * into c;
  return c;
end;
$function$;

revoke all on function public.powerhouse_record_optimization_outcome_v1(uuid,timestamptz,text,jsonb,jsonb,text)
  from public,anon,authenticated;
grant execute on function public.powerhouse_record_optimization_outcome_v1(uuid,timestamptz,text,jsonb,jsonb,text)
  to service_role;
