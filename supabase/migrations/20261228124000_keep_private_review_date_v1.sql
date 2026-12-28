-- Parent #4198. The hourly refresh (minute 13) rebuilds each open obligation from its forecast and only
-- kept a later date set by the public calibrator. The next review date of the private forecast review
-- (minute 5) was reset to the last day of the forecast, so the health row turned red again every hour.
-- Keep that date too, while the forecast is unchanged. A changed forecast drops the old review.
create or replace function public.powerhouse_merge_calibration_obligation_v1(
 p_previous_payload jsonb,p_canonical_payload jsonb,
 p_previous_due timestamptz,p_canonical_due timestamptz,p_previous_status text)
returns table(payload jsonb,due_at timestamptz,status text)
language plpgsql immutable security invoker
set search_path=pg_catalog,public
as $merge$
declare
 v_same_revision boolean := nullif(p_previous_payload->>'forecast_revision','') is not null
   and p_previous_payload->>'forecast_revision'=p_canonical_payload->>'forecast_revision';
 v_payload jsonb;
begin
 if p_previous_status='CLOSED' then
   return query select p_previous_payload,p_previous_due,'CLOSED'::text;
   return;
 end if;
 v_payload := (coalesce(p_previous_payload,'{}'::jsonb)-array['last_attempt_at','last_result','last_reason','last_confidence','private_review'])
   ||coalesce(p_canonical_payload,'{}'::jsonb);
 if v_same_revision then
   v_payload := coalesce(p_previous_payload,'{}'::jsonb)||coalesce(p_canonical_payload,'{}'::jsonb);
 elsif p_previous_payload->>'last_attempt_at' is not null then
   v_payload := v_payload||jsonb_build_object('forecast_calibration_prior_attempts_v1',
     coalesce(p_previous_payload->'forecast_calibration_prior_attempts_v1','[]'::jsonb)||
     jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
       'forecast_revision',p_previous_payload->'forecast_revision',
       'last_attempt_at',p_previous_payload->'last_attempt_at',
       'last_result',p_previous_payload->'last_result',
       'last_reason',p_previous_payload->'last_reason',
       'last_confidence',p_previous_payload->'last_confidence'))));
 end if;
 return query select v_payload,
   case when v_same_revision and (
       (p_previous_payload->>'last_result'='uncertain' and p_previous_payload->>'last_attempt_at' is not null)
       or (p_previous_payload#>>'{private_review,verdict}'='WAITING'
         and p_previous_payload#>>'{private_review,contract}'='powerhouse-private-forecast-review-v1'))
     then greatest(p_previous_due,p_canonical_due) else p_canonical_due end,
   'OPEN'::text;
end
$merge$;
revoke all on function public.powerhouse_merge_calibration_obligation_v1(jsonb,jsonb,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function public.powerhouse_merge_calibration_obligation_v1(jsonb,jsonb,timestamptz,timestamptz,text) to service_role;
