-- An expired or skipped email action without any provider side effect had no end
-- state: its handoff stayed OPEN forever (194 rows on 2 January 2027). A day on
-- which no newsletter was prepared stayed OPEN too. Close both as CANCELLED, which
-- never counts as sent, measured or learned. Sent mail keeps its original route.
-- The edit is applied to the exact reviewed function; any other source stops here.
BEGIN;
DO $patch$
DECLARE
  v_fn regprocedure := 'public.powerhouse_content_handoff_receipts_v1(timestamptz)'::regprocedure;
  v_src text := pg_get_functiondef(v_fn);
  v_edit record;
BEGIN
  IF md5(v_src) IS DISTINCT FROM 'e47ea3db0578e3ccd84cf53f25ebf626' THEN
    RAISE EXCEPTION 'UNSENT_EMAIL_HANDOFF_SOURCE_DRIFT';
  END IF;
  FOR v_edit IN SELECT * FROM (VALUES
    ($old$        OR executed_at BETWEEN p_now-interval '8 days' AND p_now
      )
$old$,
     $new$        OR executed_at BETWEEN p_now-interval '8 days' AND p_now
        OR (status IN ('expired','skipped') AND EXISTS (
          SELECT 1 FROM public.brain_obligations b
          WHERE b.obligation_type='CONTENT_HANDOFF' AND b.state='OPEN'
            AND b.capability_id='email-action:'||action_id::text))
      )
$new$),
    ($old$    v_stage:=CASE
      WHEN v_mail_proven AND v_mail_reply THEN$old$,
     $new$    v_stage:=CASE
      WHEN mail.status IN ('expired','skipped') AND mail.executed_at IS NULL
       AND nullif(mail.evidence->>'provider_message_id','') IS NULL
       AND mail.evidence->>'provider_ack_verified' IS DISTINCT FROM 'true'
       AND mail.evidence->>'possible_provider_side_effect' IS DISTINCT FROM 'true'
       AND NOT v_mail_reply THEN 'EMAIL_ACTION_CLOSED_NOT_SENT'
      WHEN v_mail_proven AND v_mail_reply THEN$new$),
    ($old$      'original-content-handoff-receipts-v1',
      v_owner,'OPEN',v_payload,p_now,p_now,1)
    ON CONFLICT(obligation_type,capability_id,business_entity,business_period,business_timezone)
    DO UPDATE SET owner=excluded.owner,evidence=excluded.evidence,updated_at=excluded.updated_at,
      version=public.brain_obligations.version+1
    WHERE public.brain_obligations.owner IS DISTINCT FROM excluded.owner
$old$,
     $new$      'original-content-handoff-receipts-v1',
      v_owner,CASE WHEN v_stage='EMAIL_ACTION_CLOSED_NOT_SENT' THEN 'CANCELLED' ELSE 'OPEN' END,
      v_payload,p_now,p_now,1)
    ON CONFLICT(obligation_type,capability_id,business_entity,business_period,business_timezone)
    DO UPDATE SET owner=excluded.owner,state=excluded.state,evidence=excluded.evidence,
      updated_at=excluded.updated_at,version=public.brain_obligations.version+1
    WHERE public.brain_obligations.owner IS DISTINCT FROM excluded.owner
       OR public.brain_obligations.state IS DISTINCT FROM excluded.state
$new$),
    ($old$  SELECT count(*) INTO v_email_due
$old$,
     $new$  -- A past day without one prepared newsletter has nothing left to hand over.
  UPDATE public.brain_obligations b
     SET state='CANCELLED',updated_at=p_now,version=b.version+1,
         evidence=b.evidence||jsonb_build_object(
           'stage','NO_NEWSLETTER_PREPARED_DAY_CLOSED','send_proven',false,
           'next_action','NONE_DAY_PASSED_WITHOUT_PREPARED_NEWSLETTER')
   WHERE b.obligation_type='CONTENT_HANDOFF' AND b.capability_id='content:email_newsletter'
     AND b.business_entity='original-provider-to-learning-chain' AND b.state='OPEN'
     AND b.business_period<v_day::text
     AND b.evidence->>'due_prepared_actions'='0'
     AND b.evidence->>'provider_message_id' IS NULL
     AND b.evidence->>'send_proven'='false';

  SELECT count(*) INTO v_email_due
$new$)
  ) AS edits(old_text,new_text) LOOP
    IF (length(v_src)-length(replace(v_src,v_edit.old_text,'')))/length(v_edit.old_text)<>1 THEN
      RAISE EXCEPTION 'UNSENT_EMAIL_HANDOFF_EDIT_NOT_UNIQUE:%',left(v_edit.old_text,60);
    END IF;
    v_src:=replace(v_src,v_edit.old_text,v_edit.new_text);
  END LOOP;
  EXECUTE v_src;
END;
$patch$;
REVOKE ALL ON FUNCTION public.powerhouse_content_handoff_receipts_v1(timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_content_handoff_receipts_v1(timestamptz) TO service_role;
COMMIT;
