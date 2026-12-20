-- Change the external selection window only. Keep the existing RPC, grants and source filters.
DO $migration$
DECLARE
  target regprocedure := 'public.powerhouse_materialize_source_backed_channel_candidates_v2(date)'::regprocedure;
  before_sql text;
  original text := 'AND extract(dow FROM p_date) <> 0 THEN';
  revised text := 'AND (extract(dow FROM p_date) <> 0 OR p_date >= DATE ''2026-12-20'') THEN';
BEGIN
  SELECT pg_get_functiondef(target) INTO STRICT before_sql;
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid=target) IS DISTINCT FROM '317b19fb3bfc7ef7826e0534b95821bb'
     OR array_length(string_to_array(before_sql,original),1) IS DISTINCT FROM 2 THEN
    RAISE EXCEPTION 'Source selection changed. Review the current RPC before applying.';
  END IF;
  EXECUTE replace(replace(before_sql, original, revised), E'Never on\n  -- Sundays.', 'Including Sundays from 2026-12-20.');
END;
$migration$;
