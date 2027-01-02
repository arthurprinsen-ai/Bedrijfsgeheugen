-- A post belongs to the experiment its own publication recorded.
-- Until now every sync took the experiment of that calendar day that was updated last.
-- On 2 January 2027 a closure gave two rows of 1 December the same update time, and the
-- next sync moved a published post to a site experiment that had never run. Seven older
-- links had the same cause: company posts were linked to a test on the personal channel,
-- or to a channel test that keeps its own receipt in social_learning_applications.
-- Order now: the publication's own record, then the link that exists, then the day,
-- and never an experiment that names another channel. Nothing else in the function changes.
BEGIN;
DO $migration$
DECLARE
  v_def text := pg_get_functiondef('public.sync_social_post_content_chain()'::regprocedure);
  v_old constant text := $old$  select * into v_experiment
  from public.social_experiments
  where tenant_id = new.tenant_id and calendar_date = v_date
  order by updated_at desc nulls last, started_at desc nulls last
  limit 1;
$old$;
  v_new constant text := $new$  select e.* into v_experiment
  from public.content_publication_obligations o
  join public.social_experiments e
    on e.experiment_id = o.experiment_id and e.tenant_id in (new.tenant_id, o.tenant_id)
  where nullif(new.external_post_id,'') is not null
    and o.external_id = new.external_post_id and o.published_at is not null
  order by (e.tenant_id = new.tenant_id) desc, o.published_at desc
  limit 1;
  if not found then
    select e.* into v_experiment
    from public.social_experiments e
    left join public.bg_post_kenmerken k
      on k.post_key = new.post_id and k.experiment_id = e.experiment_id
    where e.tenant_id = new.tenant_id
      and (e.calendar_date = v_date or k.post_key is not null)
      and coalesce(e.comparison_scope->>'kanaal', new.channel_kind, '') = coalesce(new.channel_kind, '')
    order by (k.post_key is not null) desc, e.updated_at desc nulls last,
      e.started_at desc nulls last, e.experiment_id
    limit 1;
  end if;
$new$;
BEGIN
  IF (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 THEN
    RAISE EXCEPTION 'SYNC_SOCIAL_POST_CONTENT_CHAIN_CHANGED: review the live function first';
  END IF;
  EXECUTE replace(v_def, v_old, v_new);
END $migration$;

-- Repair the links that contradict the publication. Only the experiment and the two
-- texts copied from it change; the features of the post stay as they are.
UPDATE public.bg_post_kenmerken k
   SET experiment_id = e.experiment_id,
       commercial_hypothesis = e.commercial_hypothesis,
       source_signal = nullif(e.source_signals->>0, ''),
       bijgewerkt_op = now()
  FROM public.social_posts p
  JOIN public.content_publication_obligations o
    ON o.external_id = p.external_post_id AND o.published_at IS NOT NULL
  JOIN LATERAL (
    SELECT x.* FROM public.social_experiments x
     WHERE x.experiment_id = o.experiment_id AND x.tenant_id IN (p.tenant_id, o.tenant_id)
     ORDER BY (x.tenant_id = p.tenant_id) DESC LIMIT 1) e ON true
 WHERE k.post_key = p.post_id AND nullif(p.external_post_id, '') IS NOT NULL
   AND k.experiment_id IS DISTINCT FROM e.experiment_id;
COMMIT;
