-- Parent #4198. Two measurement faults kept two loops red on days where every channel was closed:
-- the daily blog's own live proof was never recognised, and a missing newsletter consent counted as a failure.
-- Each replacement must match the current body exactly once, otherwise nothing changes.
begin;
do $patch$
declare d text;
begin
  select pg_get_functiondef('public.powerhouse_execution_status(date)'::regprocedure) into d;
  if (length(d)-length(replace(d,$a$          AND delivery_ref=coalesce(external_id,canonical_url)
        )
$a$,'')))<>length($a$          AND delivery_ref=coalesce(external_id,canonical_url)
        )
$a$)
    or strpos(d,'POWERHOUSE-DAILY-BLOG-PRODUCTION-CLOSURE-v1')>0 then
    raise exception 'EXECUTION_STATUS_SOURCE_DRIFT';
  end if;
  execute replace(d,$a$          AND delivery_ref=coalesce(external_id,canonical_url)
        )
$a$,$b$          AND delivery_ref=coalesce(external_id,canonical_url)
        )
        -- The blog has no social provider. Its own closure proof is the protected merge,
        -- the exact Netlify production deploy and a public read of the same page.
        OR (
          channel='blog'
          AND obligation_status IN ('LIVE_PROVEN','MEASURED','LEARNED')
          AND live_proven_at IS NOT NULL
          AND nullif(btrim(external_id),'') IS NOT NULL
          AND delivery_ref=external_id
          AND obligation_evidence->>'netlify_deploy_id'=external_id
          AND obligation_evidence->>'proof_contract'='POWERHOUSE-DAILY-BLOG-PRODUCTION-CLOSURE-v1'
          AND obligation_evidence->>'public_http_status'='200'
          AND obligation_evidence->>'public_canonical'=canonical_url
          AND obligation_evidence->>'github_merge_sha' ~ '^[a-f0-9]{40}$'
          AND obligation_evidence->>'netlify_production_sha' ~ '^[a-f0-9]{40}$'
        )
$b$);

  select pg_get_functiondef('public.powerhouse_loop_wait_evidence_v1(text,timestamptz)'::regprocedure) into d;
  if (length(d)-length(replace(d,$a$    v_reason := case when v_waiting then 'PUBLICATION_DAY_STILL_RUNNING' else 'PUBLICATION_MISSED_OR_BLOCKED' end;
    v_facts := jsonb_build_object('deadline',v_deadline);
$a$,'')))<>length($a$    v_reason := case when v_waiting then 'PUBLICATION_DAY_STILL_RUNNING' else 'PUBLICATION_MISSED_OR_BLOCKED' end;
    v_facts := jsonb_build_object('deadline',v_deadline);
$a$)
    or strpos(d,'OWNER_EMAIL_AUTHORIZATION_PENDING')>0 then
    raise exception 'LOOP_WAIT_SOURCE_DRIFT';
  end if;
  execute replace(d,$a$    v_reason := case when v_waiting then 'PUBLICATION_DAY_STILL_RUNNING' else 'PUBLICATION_MISSED_OR_BLOCKED' end;
    v_facts := jsonb_build_object('deadline',v_deadline);
$a$,$b$    v_reason := case when v_waiting then 'PUBLICATION_DAY_STILL_RUNNING' else 'PUBLICATION_MISSED_OR_BLOCKED' end;
    v_facts := jsonb_build_object('deadline',v_deadline);
    -- All four channels closed and only the newsletter open: that needs the owner's sender and
    -- recipient consent. It stays visible as waiting, never as success. Anything else stays a failure.
    if not v_waiting then
      select x.evidence into e from public.powerhouse_loop_assurance_receipts_v1 x
      where x.loop_key=p_loop_key and x.stage='guard' and x.observed_at>=p_now-interval '90 minutes';
      begin
        g := (e#>>'{state,result}')::jsonb;
      exception when others then g := null;
      end;
      v_waiting := coalesce(
        g->>'runDate'=v_day::text and (g->>'blocked')::integer=0
        and g->>'providerTruthHealthy'='true' and g->>'reconciliationDegraded'='false'
        and (g#>>'{incidentLearning,errors}')::integer=0
        and g#>>'{recovery,status}'='RECOVERY_DUE'
        and jsonb_array_length(g#>'{recovery,overdue}')=1
        and g#>>'{recovery,overdue,0,channel}'='email_newsletter'
        and g#>>'{recovery,overdue,0,code}'='EMAIL_CANONICAL_AUTHORIZATION_REQUIRED'
        and g#>>'{recovery,overdue,0,requiresAuthorization}'='true'
        and (public.powerhouse_content_handoff_backlog_v1(p_now)->>'recent_overdue')::integer=0
        and (select count(*) from public.content_publication_obligations c
             where c.tenant_id='canonical' and c.publication_date=v_day
               and c.channel in ('blog','instagram','linkedin_company','linkedin_personal')
               and (c.status in ('LIVE_PROVEN','MEASURED','LEARNED')
                 or (c.status='SKIPPED' and c.evidence->>'decision'='NO_PUBLISH'
                   and c.evidence#>>'{veto,active}'='true'
                   and nullif(btrim(c.evidence->>'decision_code'),'') is not null)))=4,false);
      if v_waiting then
        v_reason := 'OWNER_EMAIL_AUTHORIZATION_PENDING';
        v_facts := v_facts||jsonb_build_object('owner_action','EMAIL_CANONICAL_AUTHORIZATION_REQUIRED');
      end if;
    end if;
$b$);
end
$patch$;
revoke all on function public.powerhouse_loop_wait_evidence_v1(text,timestamptz) from public,anon,authenticated;
grant execute on function public.powerhouse_loop_wait_evidence_v1(text,timestamptz) to service_role;
commit;
