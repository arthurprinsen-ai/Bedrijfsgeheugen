-- Parent #4198. Repair of 20261226190000: a published post without a measurable
-- window was written as CANCELLED. The terminal proof guard only accepts a proven
-- no-publish veto there, so the whole reconciliation rolled back on every run.
-- The guard is right and unchanged: the handoff stays OPEN with its own stage.
do $patch$
declare
  v_def text;
  v_old text;
  v_new text;
begin
  v_def:=pg_get_functiondef('public.powerhouse_content_handoff_receipts_v1(timestamptz)'::regprocedure);
  v_old:=$q$CASE WHEN v_no_publish OR v_unmeasurable THEN 'CANCELLED'$q$;
  v_new:=$q$CASE WHEN v_no_publish THEN 'CANCELLED'$q$;
  if (length(v_def)-length(replace(v_def,v_old,'')))/length(v_old)<>1 then
    raise exception 'HANDOFF_STATE_EXPRESSION_NOT_FOUND';
  end if;
  v_def:=replace(v_def,v_old,v_new);
  v_old:=$q$IF NOT v_reuse AND NOT v_no_publish AND NOT v_unmeasurable THEN v_open$q$;
  v_new:=$q$IF NOT v_reuse AND NOT v_no_publish THEN v_open$q$;
  if (length(v_def)-length(replace(v_def,v_old,'')))/length(v_old)<>1 then
    raise exception 'HANDOFF_OPEN_COUNT_EXPRESSION_NOT_FOUND';
  end if;
  execute replace(v_def,v_old,v_new);

  -- A failed reconciliation wrote no event, so its error aged out of the health
  -- counter and looked repaired. The same hourly receipt now carries the failure.
  v_def:=pg_get_functiondef('public.powerhouse_refresh_loop_assurance_v1(timestamptz)'::regprocedure);
  v_old:=$q$      'sqlstate',v_content_handoff_failure_sqlstate
    );
$q$;
  v_new:=v_old||$q$    INSERT INTO public.powerhouse_runtime_events(
      dedupe_key,event_type,source,subject_key,channel,occurred_at,
      evidence,context,state,created_at,updated_at)
    VALUES('original-handoff-assurance:'||to_char(date_trunc('hour',p_now),'YYYYMMDDHH24'),
      'original_content_handoff_assurance','powerhouse-loop-assurance-v2',
      (p_now AT TIME ZONE 'Europe/Amsterdam')::date::text,'internal',p_now,
      v_handoff,jsonb_build_object('failure','CONTENT_HANDOFF_RECONCILIATION_FAILED'),
      'error',p_now,p_now)
    ON CONFLICT(dedupe_key) DO UPDATE SET
      occurred_at=excluded.occurred_at,evidence=excluded.evidence,
      context=excluded.context,state=excluded.state,updated_at=excluded.updated_at;
$q$;
  if (length(v_def)-length(replace(v_def,v_old,'')))/length(v_old)<>1 then
    raise exception 'HANDOFF_FAILURE_BRANCH_NOT_FOUND';
  end if;
  execute replace(v_def,v_old,v_new);
end;
$patch$;
revoke all on function public.powerhouse_content_handoff_receipts_v1(timestamptz) from public,anon,authenticated;
grant execute on function public.powerhouse_content_handoff_receipts_v1(timestamptz) to service_role;
revoke all on function public.powerhouse_refresh_loop_assurance_v1(timestamptz) from public,anon,authenticated;
grant execute on function public.powerhouse_refresh_loop_assurance_v1(timestamptz) to service_role;
