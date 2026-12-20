-- Review candidate: original bg-experimentcyclus RPC, no new registry or writer.
-- Revalidate exact live function, ACL, migration order and statement timeout before release.
BEGIN;
DO $check$
BEGIN
 IF md5(pg_catalog.pg_get_functiondef('public.bg_experimentcyclus_poort(text,jsonb)'::regprocedure))
    IS DISTINCT FROM '15fed100e19aeb5a8b7338925bfd4009' THEN
   RAISE EXCEPTION 'CRO_EXPERIMENT_POORT_REVIEW_BASE_CHANGED';
 END IF;
END;
$check$;
-- 2026-12-20, owner read-only production observation (#6563): the current
-- intern.bg_experimenten_beoordelen() reads ACTIVE rows with meetpunt and
-- onderdeel, comparing basislijn to tijdens without a holdout. Keep controlled
-- proposals out of its input, including direct writes and legacy approvals.
-- Validate existing rows too. A conflict aborts this migration without rewriting data.
ALTER TABLE public.social_experiments ADD CONSTRAINT cro_controlled_proposal_only
CHECK (comparison_scope->>'evaluation' IS DISTINCT FROM 'controlled_only' OR (
  status IN ('PLANNED','INSUFFICIENT_EVIDENCE','ROLLED_BACK')
  AND basislijn IS NULL AND resultaat IS NULL AND advies IS NULL AND learning_id IS NULL
  AND (besluit IS NULL OR (status='ROLLED_BACK' AND besluit='afgewezen'))
));

CREATE FUNCTION intern.bg_keep_controlled_scope() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $guard$
BEGIN
  IF OLD.comparison_scope->>'evaluation'='controlled_only' AND
     (NEW.comparison_scope IS DISTINCT FROM OLD.comparison_scope OR
      NEW.experiment_id IS DISTINCT FROM OLD.experiment_id OR
      NEW.tenant_id IS DISTINCT FROM OLD.tenant_id) THEN
    RAISE EXCEPTION 'CRO_CONTROLLED_SCOPE_IMMUTABLE';
  END IF;
  RETURN NEW;
END;
$guard$;
REVOKE ALL ON FUNCTION intern.bg_keep_controlled_scope() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER bg_keep_controlled_scope BEFORE UPDATE ON public.social_experiments
FOR EACH ROW WHEN (OLD.comparison_scope->>'evaluation'='controlled_only')
EXECUTE FUNCTION intern.bg_keep_controlled_scope();

CREATE OR REPLACE FUNCTION public.bg_experimentcyclus_poort(p_actie text, p_voorstel jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id text; v_pagina text; v_meetpunt text;
  v_end timestamptz := date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
  v_start timestamptz := (date_trunc('day', now() AT TIME ZONE 'UTC') - interval '28 days') AT TIME ZONE 'UTC';
  v_eligible jsonb;
begin
  if p_actie = 'beoordelen' then return intern.bg_experimenten_beoordelen();
  elsif p_actie = 'data' then
    -- expire_undeployed: free the single experiment slot after 14 days without deployment.
    update public.social_experiments set status='INSUFFICIENT_EVIDENCE', ended_at=now(), updated_at=now()
    where voorgesteld_door='bg-experimentcyclus' and status='PLANNED' and created_at < now()-interval '14 days';
    return jsonb_build_object('meet', intern.bg_meetcijfers(30), 'cyclus', intern.bg_salescyclus_cijfers(30));
  elsif p_actie = 'eligible_pages' then
    -- Receipt-backed consented TAB sessions are a necessary planning signal,
    -- not people, prospective assignments, or power/lead proof.
    with counts as (
      select pad, count(distinct sessie) as consented_receipt_sessions
      from public.bg_interacties
      where not is_robot and gebied = 'site' and gebeurtenis = 'pagina'
        and toestemming is true
        and nullif(btrim(event_uid), '') is not null
        and nullif(btrim(sessie), '') is not null
        and coalesce(gebeurd_op, ontvangen_op) >= v_start
        and coalesce(gebeurd_op, ontvangen_op) < v_end
        and char_length(pad) <= 300 and pad ~ '^/[a-zA-Z0-9/_-]*$'
        and position('//' in pad) = 0
        and pad !~* '^/(en/)?(404|intern|portaal|portal|admin)(/|$)'
      group by pad
    ), eligible as (
      select * from counts where consented_receipt_sessions >= 100
      order by consented_receipt_sessions desc, pad limit 25
    )
    select jsonb_build_object(
      'contract','bg-cro-consented-receipt-pages-v1',
      'window_start',v_start,'window_end',v_end,
      'minimum_sessions',100,
      'maximum_observed_sessions',coalesce((select max(consented_receipt_sessions) from counts),0),
      'pages',coalesce((select jsonb_agg(to_jsonb(e) order by e.consented_receipt_sessions desc,e.pad) from eligible e),'[]'::jsonb)
    ) into v_eligible;
    return v_eligible;
  elsif p_actie = 'voorstellen' then
    v_pagina := p_voorstel->>'pagina'; v_meetpunt := p_voorstel->>'meetpunt';
    if v_pagina is null or v_meetpunt is null or coalesce(p_voorstel->>'hypothese', '') = '' or (v_pagina !~ '^/[^?#[:space:]]*$' or char_length(v_pagina) > 300)
       or v_meetpunt !~ '^(klik:.{2,60}|klik_doel:.{2,80}|scroll:(25|50|75|90|100)|formulier|lead|gesprek|offerte|order)$'
       or coalesce(p_voorstel->>'onderdeel', '') not in ('site', 'seo', 'content', 'dm') then
      raise exception 'ONGELDIG_VOORSTEL';
    end if;
    -- Serialize only this existing owner. Recheck eligibility inside the insert transaction.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('bedrijfsgeheugen/bg-experimentcyclus'));
    if exists (select 1 from public.social_experiments
      where tenant_id='bedrijfsgeheugen' and voorgesteld_door='bg-experimentcyclus'
        and status in ('PLANNED','ACTIVE')) then raise exception 'CRO_SLOT_BUSY'; end if;
    v_eligible := public.bg_experimentcyclus_poort('eligible_pages',null);
    if not exists (select 1 from jsonb_array_elements(v_eligible->'pages') as e
      where e->>'pad'=v_pagina and (p_voorstel->>'min_steekproef')::integer between 50 and 500
        and (p_voorstel->>'looptijd_dagen')::integer between 7 and 60
        and floor((e->>'consented_receipt_sessions')::numeric * (p_voorstel->>'looptijd_dagen')::integer / 28)
          >= 2*(p_voorstel->>'min_steekproef')::integer) then
      raise exception 'CRO_RECEIPT_FLOOR_UNPROVEN';
    end if;
    v_id := 'bgx-' || to_char(now(), 'YYYYMMDD') || '-' || substr(md5(v_pagina || v_meetpunt || now()::text), 1, 6);
    insert into public.social_experiments (tenant_id, experiment_id, hypothesis, primary_metric, comparison_scope, status, started_at, created_at, updated_at,
      onderdeel, pagina, controle, variant, meetpunt, min_steekproef, looptijd_dagen, onderbouwing, voorgesteld_door)
    values ('bedrijfsgeheugen', v_id, left(p_voorstel->>'hypothese', 400), v_meetpunt,
      jsonb_build_object('methode', 'prospective_sticky_holdout_v1', 'pagina', v_pagina,
        'arms', jsonb_build_array('holdout','treatment'), 'unit','consented_subject',
        'requires_production_readback',true,'requires_admin_activation',true,
        'requires_assignment_before_exposure',true,'evaluation','controlled_only'), 'PLANNED', now(), now(), now(),
      p_voorstel->>'onderdeel', v_pagina, left(p_voorstel->>'controle', 300), left(p_voorstel->>'variant', 400), v_meetpunt,
      greatest(20, least(coalesce((p_voorstel->>'min_steekproef')::int, 50), 500)), greatest(7, least(coalesce((p_voorstel->>'looptijd_dagen')::int, 21), 60)),
      left(p_voorstel->>'onderbouwing', 800), 'bg-experimentcyclus');
    return jsonb_build_object('experiment_id', v_id);
  end if;
  raise exception 'ONBEKENDE_ACTIE';
end;
$function$;
REVOKE ALL ON FUNCTION public.bg_experimentcyclus_poort(text,jsonb) FROM PUBLIC, anon, authenticated;
COMMIT;
