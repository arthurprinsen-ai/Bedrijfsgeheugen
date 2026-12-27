-- Parent #4198. The LinkedIn loop only starts an experiment that can be judged.
-- The judge, its minimum of four posts and every existing row are unchanged.
do $patch$
declare
  v_fn constant regprocedure := 'public.bg_social_lus_cyclus(text,date)'::regprocedure;
  v_def text := pg_get_functiondef(v_fn);
  v_old constant text := $o$  v_dims := case p_channel when 'linkedin_company' then array['hook_type']$o$;
  v_new constant text := $n$  -- The writer of the personal post never receives the variant, and the judge accepts
  -- company posts only. Such an experiment could only expire. Observation continues.
  if p_channel='linkedin_personal' then
    return jsonb_build_object('state', 'ALLEEN_OBSERVATIE', 'meting_state', v_state, 'beoordeeld', v_beoordeeld,
      'reden', 'PERSONAL_VARIANT_NOT_APPLIED_BY_WRITER', 'tags_backfill', v_tags, 'personal_observational_analysis', v_personal_analysis);
  end if;
  -- The judge compares company impressions and needs four measured baseline posts with a median above zero.
  if coalesce((v_basis->>'gemeten_impressies')::int,0) < 4 or coalesce(v_med_imp,0) <= 0 then
    return jsonb_build_object('state', 'BASISLIJN_ONVOLDOENDE', 'meting_state', v_state, 'beoordeeld', v_beoordeeld,
      'gemeten_basislijn', coalesce((v_basis->>'gemeten_impressies')::int,0), 'nodig', 4, 'tags_backfill', v_tags, 'personal_observational_analysis', v_personal_analysis);
  end if;

  v_dims := case p_channel when 'linkedin_company' then array['hook_type']$n$;
begin
  if position('BASISLIJN_ONVOLDOENDE' in v_def)>0
     or (length(v_def)-length(replace(v_def,v_old,'')))/length(v_old)<>1 then
    raise exception 'SOCIAL_LOOP_PATCH_BASE_CHANGED';
  end if;
  execute replace(v_def,v_old,v_new);
end;
$patch$;

revoke all on function public.bg_social_lus_cyclus(text,date) from public,anon,authenticated;
grant execute on function public.bg_social_lus_cyclus(text,date) to service_role;
