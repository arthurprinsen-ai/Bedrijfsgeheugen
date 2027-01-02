-- The original handoff audit contradicted its own timetable in two ways (measured 2 January 2027).
-- 1. An experiment outcome or learning application is actionable 8 days after measurement, yet
--    the audit called the receiver "not claimed" after 8 hours: 7 of the 15 red handoffs.
-- 2. Its publication window closed after 8 days, always before that 8-day deadline arrived.
--    0 of 110 measured publications since 1 November could become overdue, so a real miss vanished.
-- The early alarm now waits for the stage's own start, and a measured handoff stays in the audit
-- long enough to become overdue. Publication and measurement alarms are unchanged. No outcome,
-- claim or proof is written. The edit applies to the exact reviewed function only.
BEGIN;
DO $patch$
DECLARE
  v_fn regprocedure := 'public.powerhouse_original_handoff_receipt_audit_v1(timestamptz)'::regprocedure;
  v_src text := pg_get_functiondef(v_fn);
  v_edit record;
BEGIN
  IF md5(v_src) IS DISTINCT FROM '07381ddf5ed8777fca27ce2d20e4d56a' THEN
    RAISE EXCEPTION 'HANDOFF_AUDIT_MATURITY_SOURCE_DRIFT';
  END IF;
  FOR v_edit IN SELECT * FROM (VALUES
    ($old$        (p_now at time zone 'Europe/Amsterdam')::date-8
        and (p_now at time zone 'Europe/Amsterdam')::date
$old$,
     $new$        (p_now at time zone 'Europe/Amsterdam')::date
          -case when o.measured_at is not null then 14 else 8 end
        and (p_now at time zone 'Europe/Amsterdam')::date
$new$),
    ($old$                  -- Compare with the actual cadence of the ORIGINAL owner.
$old$,
     $new$                  -- These stages cannot start before their own actionable time.
                  and (excluded.evidence->>'next_stage' not in
                      ('EXPERIMENT_OUTCOME_NOT_PROVEN',
                       'LEARNING_APPLICATION_ACK_MISSING')
                    or coalesce((excluded.evidence->>'stage_execution_mature')::boolean,false))
                  -- Compare with the actual cadence of the ORIGINAL owner.
$new$),
    ($old$    'owner_claim_is_not_processing_proof',true,
$old$,
     $new$    'waiting_for_own_start_not_success',(
      select count(*)::int from public.powerhouse_runtime_events w
      where w.event_type='original_content_handoff_ack_audit'
        and w.dedupe_key like 'original-handoff:%'
        and w.evidence->>'next_stage' in
          ('EXPERIMENT_OUTCOME_NOT_PROVEN','LEARNING_APPLICATION_ACK_MISSING')
        and w.evidence->>'stage_execution_mature'='false'
        and (w.evidence->>'checked_at_utc')::timestamptz=p_now),
    'owner_claim_is_not_processing_proof',true,
$new$)
  ) AS edits(old_text,new_text) LOOP
    IF (length(v_src)-length(replace(v_src,v_edit.old_text,'')))/length(v_edit.old_text)<>1 THEN
      RAISE EXCEPTION 'HANDOFF_AUDIT_MATURITY_EDIT_NOT_UNIQUE:%',left(v_edit.old_text,60);
    END IF;
    v_src:=replace(v_src,v_edit.old_text,v_edit.new_text);
  END LOOP;
  EXECUTE v_src;
END;
$patch$;
REVOKE ALL ON FUNCTION public.powerhouse_original_handoff_receipt_audit_v1(timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_original_handoff_receipt_audit_v1(timestamptz) TO service_role;
COMMIT;
