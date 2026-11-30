#!/usr/bin/env bash
set -euo pipefail
# Synthetic fixtures only; never run this test against production.
case "${DATABASE_URL:-}" in
  postgresql://postgres:test-only@localhost:5432/lease_integration) ;;
  *) echo "FORECAST_REPLAY_REQUIRES_DISPOSABLE_POSTGRES" >&2; exit 78 ;;
esac
migration='supabase/migrations/20261130111124_forecast_resolution_temporal_fence_v1.sql'
test -s "$migration"
{
cat <<'SQL'
BEGIN;
SET LOCAL TIME ZONE 'UTC';
DO $$ BEGIN
  IF current_database() <> 'lease_integration' OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999 THEN
    RAISE EXCEPTION 'FORECAST_REPLAY_WRONG_DATABASE';
  END IF;
END $$;
DO $roles$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $roles$;
CREATE SCHEMA forecast_resolution_temporal_replay;
CREATE TABLE forecast_resolution_temporal_replay.powerhouse_forecasts (
  forecast_id integer PRIMARY KEY, probability numeric, expected_lead_days integer,
  horizon_start date, horizon_end date, scope text, scope_key text, topic_key text,
  created_at timestamptz
);
CREATE TABLE forecast_resolution_temporal_replay.powerhouse_sales_outcomes (
  outcome_id integer PRIMARY KEY, outcome_type text, occurred_at timestamptz,
  dedupe_key text, evidence jsonb, person_key text, company_key text
);
CREATE TABLE forecast_resolution_temporal_replay.powerhouse_forecast_calibration (
  forecast_id integer, outcome_value integer
);
INSERT INTO forecast_resolution_temporal_replay.powerhouse_forecasts
SELECT n, .4, 7, DATE '2026-11-01', DATE '2026-11-07',
       CASE WHEN n=3 THEN 'company' ELSE 'person' END,
       CASE WHEN n=3 THEN 'synthetic-company' WHEN n=9 THEN '' ELSE 'synthetic-'||n END,
       CASE WHEN n=5 THEN 'other_topic' ELSE 'commercial_progression' END,
       TIMESTAMPTZ '2026-11-02 12:00:00+00'
FROM generate_series(1,9) n;
INSERT INTO forecast_resolution_temporal_replay.powerhouse_sales_outcomes
(outcome_id,outcome_type,occurred_at,person_key,company_key) VALUES
 (11,'reply','2026-11-01 10:00:00+00','synthetic-1',null),
 (12,'reply','2026-11-02 12:00:00+00','synthetic-1',null),
 (13,'reply','2026-11-02 12:00:01+00','synthetic-1',null),
 (14,'meeting_booked','2026-11-03 12:00:00+00','synthetic-1',null),
 (21,'reply','2026-11-02 11:59:59+00','synthetic-2',null),
 (31,'meeting_booked','2026-11-03 10:00:00+00',null,'SYNTHETIC-COMPANY'),
 (41,'reply','2026-11-08 10:00:00+00','synthetic-4',null),
 (51,'reply','2026-11-03 10:00:00+00','synthetic-5',null),
 (61,'reply','2026-11-03 10:00:00+00','synthetic-6',null),
 (71,'reply','2026-11-03 10:00:00+00','unrelated',null),
 (81,'not_executed','2026-11-03 10:00:00+00','synthetic-8',null),
 (91,'reply','2026-11-03 10:00:00+00','',null);
INSERT INTO forecast_resolution_temporal_replay.powerhouse_forecast_calibration VALUES(6,1);
SQL
# Run the exact candidate migration against synthetic relations in an isolated schema.
sed 's/public\./forecast_resolution_temporal_replay./g' "$migration"
cat <<'SQL'
DO $proof$
DECLARE actual integer[];
BEGIN
  SELECT array_agg(outcome_id ORDER BY forecast_id) INTO actual
  FROM forecast_resolution_temporal_replay.powerhouse_forecast_resolution_candidates_v3;
  IF actual IS DISTINCT FROM ARRAY[13,31] THEN
    RAISE EXCEPTION 'FORECAST_TEMPORAL_FENCE_REPLAY_MISMATCH: %', actual;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid='forecast_resolution_temporal_replay.powerhouse_forecast_resolution_candidates_v3'::regclass
      AND reloptions @> ARRAY['security_invoker=true']
  ) THEN RAISE EXCEPTION 'FORECAST_REPLAY_SECURITY_INVOKER_LOST'; END IF;
  IF has_table_privilege('anon','forecast_resolution_temporal_replay.powerhouse_forecast_resolution_candidates_v3','SELECT')
     OR has_table_privilege('authenticated','forecast_resolution_temporal_replay.powerhouse_forecast_resolution_candidates_v3','SELECT')
     OR NOT has_table_privilege('service_role','forecast_resolution_temporal_replay.powerhouse_forecast_resolution_candidates_v3','SELECT') THEN
    RAISE EXCEPTION 'FORECAST_REPLAY_INTERNAL_VIEW_ACL_MISMATCH';
  END IF;
  IF (SELECT count(*) FROM forecast_resolution_temporal_replay.powerhouse_forecasts)<>9 OR
     (SELECT count(*) FROM forecast_resolution_temporal_replay.powerhouse_sales_outcomes)<>12 OR
     (SELECT count(*) FROM forecast_resolution_temporal_replay.powerhouse_forecast_calibration)<>1 THEN
    RAISE EXCEPTION 'FORECAST_REPLAY_SOURCE_MUTATION';
  END IF;
END $proof$;
ROLLBACK;
SQL
} | psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1
echo FORECAST_TEMPORAL_FENCE_POSTGRES17_PROVEN
