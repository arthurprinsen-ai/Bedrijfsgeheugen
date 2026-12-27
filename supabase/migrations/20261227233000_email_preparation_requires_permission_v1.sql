-- Parent #4198. Outreach is prepared only for a recipient the sender may mail.
-- The rule equals hasDocumentedCommercialEmailAuthority in
-- supabase/functions/_shared/outreach-human-copy-guard.mjs. It grants nothing.
create or replace function public.powerhouse_has_commercial_email_permission_v1(p_extra jsonb)
returns boolean
language plpgsql stable
set search_path to 'pg_catalog'
as $fn$
declare
  p jsonb := p_extra->'email_marketing_permission';
  v_revoked jsonb := p_extra->'approval_revoked';
  v_at text;
begin
  if jsonb_typeof(p_extra) is distinct from 'object' or jsonb_typeof(p) is distinct from 'object' then return false; end if;
  if v_revoked='true'::jsonb or (jsonb_typeof(v_revoked) in ('object','array') and v_revoked not in ('{}'::jsonb,'[]'::jsonb)) then return false; end if;
  if p->'revoked'='true'::jsonb or p->>'status'='revoked' then return false; end if;
  v_at := coalesce(nullif(p->>'observed_at',''),nullif(p->>'granted_at',''),nullif(p->>'recorded_at',''));
  if v_at is null or not pg_input_is_valid(v_at,'timestamptz') or v_at::timestamptz>now() then return false; end if;
  if length(btrim(coalesce(p->>'evidence_ref','')))<12 then return false; end if;
  if p->>'basis'='explicit_opt_in' then
    return coalesce(p->'granted'='true'::jsonb and p->>'purpose'='commercial_email',false);
  elsif p->>'basis'='existing_customer_soft_opt_in' then
    return coalesce(p->'existing_customer_verified'='true'::jsonb and p->'similar_products_or_services'='true'::jsonb
      and p->'opt_out_offered_at_collection'='true'::jsonb and p->'opt_out_available_now'='true'::jsonb
      and length(btrim(coalesce(p->>'transaction_ref','')))>=5,false);
  end if;
  return false;
end;
$fn$;
revoke all on function public.powerhouse_has_commercial_email_permission_v1(jsonb) from public,anon,authenticated;
grant execute on function public.powerhouse_has_commercial_email_permission_v1(jsonb) to service_role;

-- An expression that is not found exactly once stops the migration.
do $patch$
declare
  v_def text;
  r record;
begin
  for r in select * from (values
    (1,'public.powerhouse_prepare_connection_email_activation_v1(date,integer)',
$o$      and coalesce(c.extra->>'human_approved','')='true'$o$,
$n$      and coalesce(c.extra->>'human_approved','')='true'
      and public.powerhouse_has_commercial_email_permission_v1(c.extra)$n$),
    (2,'public.powerhouse_prepare_connection_relationship_email_v1(date,integer)',
$o$      and coalesce(c.extra->>'human_approved','')='true'$o$,
$n$      and coalesce(c.extra->>'human_approved','')='true'
      and public.powerhouse_has_commercial_email_permission_v1(c.extra)$n$),
    (3,'public.powerhouse_prepare_connection_email_activation_v1(date,integer)',
$o$    'prepared',v_inserted,$o$,
$n$    'state',case when v_inserted>0 then 'PREPARED' else 'NO_NEW_AUTHORIZED_PREPARED_RECIPIENT' end,
    'prepared',v_inserted,$n$),
    (4,'public.powerhouse_prepare_connection_relationship_email_v1(date,integer)',
$o$    'prepared',v_inserted,$o$,
$n$    'state',case when v_inserted>0 then 'PREPARED' else 'NO_NEW_AUTHORIZED_PREPARED_RECIPIENT' end,
    'prepared',v_inserted,$n$),
    -- The health row names the real reason. Its status rule is unchanged.
    (5,'public.powerhouse_email_execution_watchdog_v1(timestamptz)',
$o$      when v_held_research>0 then 'Original emails$o$,
$n$      when not exists(select 1 from public.bg_connecties c where nullif(btrim(coalesce(c.email,'')),'') is not null
        and public.powerhouse_has_commercial_email_permission_v1(c.extra))
      then 'No contact has a recorded email permission; nothing is prepared or sent.'
      when v_held_research>0 then 'Original emails$n$),
    (6,'public.powerhouse_email_execution_watchdog_v1(timestamptz)',
$o$      'awaiting_verified_source',v_held_research,$o$,
$n$      'awaiting_verified_source',v_held_research,
      'authorized_recipients',(select count(*) from public.bg_connecties c where nullif(btrim(coalesce(c.email,'')),'') is not null
        and public.powerhouse_has_commercial_email_permission_v1(c.extra)),$n$)
  ) x(step,fn,old_text,new_text) order by step
  loop
    v_def := pg_get_functiondef(r.fn::regprocedure);
    if position(r.new_text in v_def)>0
       or (length(v_def)-length(replace(v_def,r.old_text,'')))/length(r.old_text)<>1 then
      raise exception 'EMAIL_PERMISSION_PATCH_BASE_CHANGED: step %',r.step;
    end if;
    execute replace(v_def,r.old_text,r.new_text);
  end loop;
end;
$patch$;
