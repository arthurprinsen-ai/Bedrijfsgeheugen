import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const migration = readFileSync(new URL(
  '../supabase/migrations/20261207074500_original_reconciliation_channel_isolation_v1.sql',
  import.meta.url), 'utf8');
const baseline = readFileSync(new URL(
  '../supabase/migrations/20261104052001_original_personal_reconciler_nested_builder_proof_v1.sql',
  import.meta.url), 'utf8');
const identityGuard = readFileSync(new URL(
  '../supabase/migrations/20261007113609_linkedin_personal_ai_native_builder_obligation_gate_v2.sql',
  import.meta.url), 'utf8');
const functionSql = text => {
  const match = text.match(/create or replace function public\.powerhouse_reconcile_content_outcomes_v1[\s\S]+?\$function\$;/i);
  assert.ok(match, 'exact original reconciler definition required');
  return match[0];
};
const candidateFunction = functionSql(migration);
const baselineFunction = functionSql(baseline);
const migrationInTransaction = migration.replace(/^BEGIN;$/m, '').replace(/^COMMIT;$/m, '');
const expectedDenial = 'LINKEDIN_PERSONAL_DISPATCH_BLOCKED: no artifact with verified personal truth, verified observational personal-life source, or verified AI-native builder-event lineage';

test('only the exact original personal identity denial is isolated per channel', () => {
  assert.match(candidateFunction, /loop\s+v_updated_before_channel[\s\S]*?\bbegin\s+v_ob_channel/);
  assert.match(candidateFunction, /exception when SQLSTATE 'P0001' then/);
  assert.ok(candidateFunction.includes("r.channel is distinct from 'linkedin_personal'"));
  assert.ok(candidateFunction.includes("SQLERRM <> '" + expectedDenial + "'"));
  assert.match(candidateFunction, /SQLERRM <> [\s\S]*?then\s+raise;/);
  assert.doesNotMatch(candidateFunction, /exception when others/i);
  assert.match(candidateFunction, /'ok',v_blocked=0 and v_isolated_boundaries=0/);
  assert.match(candidateFunction, /insert into public\.bg_gezondheid/);
  assert.match(candidateFunction, /'reconciliation','fout'/);
});

test('migration preserves the original authority and makes no live data backfill', () => {
  assert.equal((migration.match(/CREATE OR REPLACE FUNCTION/g) || []).length, 1);
  assert.match(migration, /8159ced3fe497497d47eea817c0d6d10/);
  assert.match(migration, /ORIGINAL_RECONCILER_REVIEW_BASE_CHANGED/);
  assert.match(migration, /SECURITY DEFINER/);
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.powerhouse_reconcile_content_outcomes_v1\(date\)\s+FROM PUBLIC, anon, authenticated/);
  const outsideFunction = migration.replace(candidateFunction, '');
  assert.doesNotMatch(outsideFunction, /\bUPDATE\b|\bINSERT\b|\bDELETE\b|\bTRUNCATE\b/i);
  assert.doesNotMatch(migration, /ALTER TABLE|ALTER ROLE|CREATE TRIGGER|DISABLE TRIGGER|GRANT EXECUTE|cron\.schedule|http_post|supabase functions deploy/i);
});

// This is a throwaway PostgreSQL fixture: existing public tables cause CREATE to
// fail before any real evidence is touched. The entire fixture rolls back.
// No test makes a provider request or executes a scheduler.
const dbUrl = process.env.ORIGINAL_RECONCILE_TEST_DATABASE_URL;
const pgliteModule = process.env.ORIGINAL_RECONCILE_TEST_PGLITE_MODULE;
const psqlAvailable = !!dbUrl && spawnSync('psql', ['--version']).status === 0;
const skipDatabase = pgliteModule || psqlAvailable
  ? false
  : 'set ORIGINAL_RECONCILE_TEST_DATABASE_URL with psql, or an isolated ORIGINAL_RECONCILE_TEST_PGLITE_MODULE';

// Synthetic dates and provider identifiers; no production records are embedded.
const fixtures = [
  ['2000-01-03', 'urn:li:share:1000000000000000001'],
  ['2000-01-04', 'urn:li:share:1000000000000000002'],
  ['2000-01-05', 'urn:li:share:1000000000000000003'],
  ['2000-01-06', 'urn:li:share:1000000000000000004'],
  ['2000-01-07', 'urn:li:share:1000000000000000005'],
];
const quote = value => "'" + String(value).replaceAll("'", "''") + "'";
const fixtureValues = fixtures.map(([day, id]) => '(' + quote(day) + '::date,' + quote(id) + ')').join(',');
const fixtureSql = `
BEGIN;
SET LOCAL TIME ZONE 'UTC';
DO $roles$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role; END IF;
END;
$roles$;
CREATE TABLE public.content_publication_obligations (
  tenant_id text, publication_date date, channel text, status text,
  external_id text, canonical_url text, evidence jsonb NOT NULL DEFAULT '{}',
  last_error text, next_action text, published_at timestamptz, updated_at timestamptz,
  PRIMARY KEY (tenant_id,publication_date,channel));
CREATE TABLE public.powerhouse_channel_decisions (
  run_date date, channel text, state text, decision text,
  delivery_ref text, delivery_evidence jsonb NOT NULL DEFAULT '{}');
CREATE TABLE public.powerhouse_content_artifacts (
  run_date date, channel text, status text, artifact_type text,
  generation_evidence jsonb NOT NULL DEFAULT '{}');
CREATE TABLE public.bg_gezondheid (
  gemeten_op timestamptz, onderdeel text, soort text, status text,
  detail text, gegevens jsonb);
CREATE FUNCTION public.powerhouse_jsonb_object_v1(value jsonb) RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $sql$
  SELECT CASE WHEN jsonb_typeof(value)='object' THEN value ELSE '{}'::jsonb END
$sql$;
CREATE FUNCTION public.powerhouse_jsonb_true(value jsonb, key text) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $sql$
  SELECT coalesce(value->>key,'false')='true'
$sql$;
CREATE FUNCTION public.sync_content_publication_obligations(p_from date,p_to date)
RETURNS integer LANGUAGE sql AS $sql$ SELECT 0 $sql$;
${identityGuard}
CREATE TRIGGER original_personal_identity_guard
BEFORE INSERT OR UPDATE ON public.content_publication_obligations
FOR EACH ROW EXECUTE FUNCTION public.enforce_linkedin_personal_obligation_identity_gate_v3();
${baselineFunction}
REVOKE ALL ON FUNCTION public.powerhouse_reconcile_content_outcomes_v1(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_reconcile_content_outcomes_v1(date) TO service_role;
CREATE TEMP TABLE fixture_company_receipts(day date,provider_id text);
INSERT INTO fixture_company_receipts VALUES ${fixtureValues};
INSERT INTO public.content_publication_obligations(
  tenant_id,publication_date,channel,status,external_id,evidence)
SELECT 'canonical',day,'linkedin_company','LIVE_PROVEN',provider_id,
  jsonb_build_object('provider_truth_verified',true,'provider_publication_ack_verified',true,
    'provider_create_success',true,'author_urn','urn:li:organization:1000000000000000000')
FROM fixture_company_receipts;
INSERT INTO public.content_publication_obligations(
  tenant_id,publication_date,channel,status,evidence)
SELECT 'canonical',day,'linkedin_personal','BLOCKED',
  '{"personal_truth_verified":false,"fixture":"identity-denied-original-row"}'::jsonb
FROM fixture_company_receipts;
INSERT INTO public.powerhouse_channel_decisions(
  run_date,channel,state,decision,delivery_ref,delivery_evidence)
SELECT day,'linkedin_company','published','publish',provider_id,
  '{"provider_truth_verified":true,"provider_publication_ack_verified":true,"provider_create_success":true}'::jsonb
FROM fixture_company_receipts;
INSERT INTO public.powerhouse_channel_decisions(
  run_date,channel,state,decision,delivery_ref,delivery_evidence)
SELECT day,'linkedin_personal','published','publish','urn:li:share:fixture-personal',
  '{"provider_truth_verified":false,"provider_publication_ack_verified":true,"provider_create_success":true}'::jsonb
FROM fixture_company_receipts;

-- Reproduce the actual bug with the original code and original identity guard.
DO $case$
BEGIN
  BEGIN
    PERFORM public.powerhouse_reconcile_content_outcomes_v1(date '2000-01-03');
    RAISE EXCEPTION 'TEST_EXPECTED_ORIGINAL_IDENTITY_DENIAL';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> ${quote(expectedDenial)} THEN RAISE; END IF;
  END;
  IF EXISTS(SELECT 1 FROM public.content_publication_obligations WHERE canonical_url IS NOT NULL) THEN
    RAISE EXCEPTION 'TEST_ORIGINAL_FUNCTION_DID_NOT_ROLL_BACK_COMPANY_PROJECTION';
  END IF;
END;
$case$;

-- Execute the actual guarded migration twice: initial upgrade and exact replay.
${migrationInTransaction}
${migrationInTransaction}
DO $acl$
BEGIN
  IF has_function_privilege('anon','public.powerhouse_reconcile_content_outcomes_v1(date)','execute')
     OR has_function_privilege('authenticated','public.powerhouse_reconcile_content_outcomes_v1(date)','execute')
     OR NOT has_function_privilege('service_role','public.powerhouse_reconcile_content_outcomes_v1(date)','execute') THEN
    RAISE EXCEPTION 'TEST_ORIGINAL_EXECUTE_AUTHORITY_CHANGED';
  END IF;
END;
$acl$;

DO $case$
DECLARE
  r record;
  result jsonb;
  original_personal jsonb;
  repaired_personal jsonb;
  repeat_result jsonb;
BEGIN
  FOR r IN SELECT * FROM fixture_company_receipts ORDER BY day LOOP
    SELECT to_jsonb(o) INTO original_personal
    FROM public.content_publication_obligations o
    WHERE publication_date=r.day AND channel='linkedin_personal';
    result := public.powerhouse_reconcile_content_outcomes_v1(r.day);
    IF result->>'ok'<>'false' OR (result->>'isolated_channel_boundary_count')::int<>1
       OR result#>>'{isolated_channel_boundaries,0,reason}'<>${quote(expectedDenial)}
       OR result#>>'{isolated_channel_boundaries,0,republish_forbidden}'<>'true'
       OR result#>>'{isolated_channel_boundaries,0,provider_truth_verified}'<>'false' THEN
      RAISE EXCEPTION 'TEST_DENIED_CHANNEL_MUST_REMAIN_UNHEALTHY: %',result;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.content_publication_obligations
      WHERE publication_date=r.day AND channel='linkedin_company'
        AND status='LIVE_PROVEN' AND external_id=r.provider_id
        AND canonical_url='https://www.linkedin.com/feed/update/'||r.provider_id||'/'
        AND evidence->>'provider_truth_verified'='true'
        AND evidence->>'republish_forbidden'='true') THEN
      RAISE EXCEPTION 'TEST_COMPANY_PROVIDER_PROJECTION_DID_NOT_SURVIVE';
    END IF;
    SELECT to_jsonb(o) INTO repaired_personal
    FROM public.content_publication_obligations o
    WHERE publication_date=r.day AND channel='linkedin_personal';
    IF original_personal IS DISTINCT FROM repaired_personal THEN
      RAISE EXCEPTION 'TEST_PERSONAL_DENIAL_OR_PROOF_WAS_CHANGED';
    END IF;
    repeat_result := public.powerhouse_reconcile_content_outcomes_v1(r.day);
    IF repeat_result->>'ok'<>'false'
       OR repeat_result->>'isolated_channel_boundary_count'<>'1' THEN
      RAISE EXCEPTION 'TEST_REPEAT_MUST_KEEP_UNRESOLVED_BOUNDARY';
    END IF;
  END LOOP;
  IF (SELECT count(*) FROM public.bg_gezondheid
      WHERE status='fout' AND gegevens->>'stage'='reconcile_original_channel'
        AND gegevens->>'original_obligation_unchanged'='true') <> 10 THEN
    RAISE EXCEPTION 'TEST_DURABLE_ERROR_RECEIPT_MISSING';
  END IF;
END;
$case$;

-- PL/pgSQL variables survive subtransaction rollback. A late identity denial
-- must discard counters incremented before the rejected UPDATE as well.
INSERT INTO public.content_publication_obligations(
  tenant_id,publication_date,channel,status,evidence)
VALUES('canonical',date '2000-01-08','linkedin_personal','BLOCKED','{}'::jsonb);
INSERT INTO public.powerhouse_channel_decisions(
  run_date,channel,state,decision,delivery_ref,delivery_evidence)
VALUES(date '2000-01-08','linkedin_personal','published','publish',NULL,
  '{"provider_truth_verified":true,"personal_truth_verified":true}'::jsonb);
DO $counter$
DECLARE result jsonb;
BEGIN
  result := public.powerhouse_reconcile_content_outcomes_v1(date '2000-01-08');
  IF result->>'ok'<>'false' OR result->>'updated'<>'0'
     OR result->>'provider_truth_verified_count'<>'0'
     OR result->>'isolated_channel_boundary_count'<>'1' THEN
    RAISE EXCEPTION 'TEST_REJECTED_CHANNEL_COUNTERS_ESCAPED_ROLLBACK: %',result;
  END IF;
END;
$counter$;

-- Unrelated errors at the same write boundary must still abort the transaction.
CREATE FUNCTION public.fixture_unexpected_failure() RETURNS trigger
LANGUAGE plpgsql AS $fault$
DECLARE mode text := current_setting('fixture.reconcile_fault',true);
BEGIN
  IF NEW.channel='linkedin_company' AND mode='p0001' THEN
    RAISE EXCEPTION 'UNRELATED_COMPANY_AUTHORIZATION_FAILURE';
  ELSIF NEW.channel='linkedin_company' AND mode='23514' THEN
    RAISE EXCEPTION USING errcode='23514',message='UNRELATED_CONSTRAINT_FAILURE';
  ELSIF NEW.channel='linkedin_company' AND mode='same_message_other_channel' THEN
    RAISE EXCEPTION ${quote(expectedDenial)};
  END IF;
  RETURN NEW;
END;
$fault$;
CREATE TRIGGER fixture_fail_before_projection BEFORE UPDATE
ON public.content_publication_obligations
FOR EACH ROW EXECUTE FUNCTION public.fixture_unexpected_failure();
DO $case$
DECLARE mode text; expected_code text; expected_message text; before_count int;
BEGIN
  FOREACH mode IN ARRAY ARRAY['p0001','23514','same_message_other_channel'] LOOP
    PERFORM set_config('fixture.reconcile_fault',mode,true);
    expected_code := CASE WHEN mode='23514' THEN '23514' ELSE 'P0001' END;
    expected_message := CASE mode
      WHEN '23514' THEN 'UNRELATED_CONSTRAINT_FAILURE'
      WHEN 'p0001' THEN 'UNRELATED_COMPANY_AUTHORIZATION_FAILURE'
      ELSE ${quote(expectedDenial)} END;
    SELECT count(*) INTO before_count FROM public.bg_gezondheid;
    BEGIN
      PERFORM public.powerhouse_reconcile_content_outcomes_v1(date '2000-01-03');
      RAISE EXCEPTION 'TEST_UNRELATED_FAILURE_SWALLOWED';
    EXCEPTION WHEN OTHERS THEN
      IF SQLSTATE<>expected_code OR SQLERRM<>expected_message THEN RAISE; END IF;
    END;
    IF (SELECT count(*) FROM public.bg_gezondheid)<>before_count THEN
      RAISE EXCEPTION 'TEST_UNRELATED_FAILURE_DID_NOT_ROLL_BACK';
    END IF;
  END LOOP;
  PERFORM set_config('fixture.reconcile_fault','',true);
END;
$case$;

-- A source-complete personal identity still passes the unchanged guard.
INSERT INTO public.powerhouse_content_artifacts(
  run_date,channel,status,artifact_type,generation_evidence)
VALUES(date '2000-01-03','linkedin_personal','content_ready','linkedin_post',
 '{"personal_life_topic":true,"personal_truth_verified":true,"arthur_anchor_verified":true,"first_person_claims_verified":true,"business_topic":false}'::jsonb);
DO $case$
DECLARE result jsonb;
BEGIN
  result := public.powerhouse_reconcile_content_outcomes_v1(date '2000-01-03');
  IF result->>'isolated_channel_boundary_count'<>'0' THEN
    RAISE EXCEPTION 'TEST_VERIFIED_PERSONAL_IDENTITY_REJECTED';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.content_publication_obligations
    WHERE publication_date=date '2000-01-03' AND channel='linkedin_personal'
      AND status='PUBLISHED' AND external_id='urn:li:share:fixture-personal'
      AND evidence->>'provider_truth_verified'='false') THEN
    RAISE EXCEPTION 'TEST_PERSONAL_CREATE_ACK_MUST_NOT_INVENT_INDEPENDENT_READBACK';
  END IF;
END;
$case$;
SELECT 'original_channel_isolation_regression_passed' AS regression;
ROLLBACK;
`;

test('actual PostgreSQL keeps company readback while original personal guard fails and rethrows unknown faults',
  { skip: skipDatabase }, async t => {
  if (pgliteModule) {
    const { PGlite } = await import(pathToFileURL(pgliteModule).href);
    const db = new PGlite();
    try {
      const version = await db.query('SELECT version() AS version');
      t.diagnostic(version.rows[0].version);
      const results = await db.exec(fixtureSql);
      assert.ok(results.some(result => result.rows?.some(row =>
        row.regression === 'original_channel_isolation_regression_passed')));
    } finally { await db.close(); }
    return;
  }
  const result = spawnSync('psql',
    [dbUrl, '-X', '-A', '-t', '-q', '-v', 'ON_ERROR_STOP=1'],
    { input: fixtureSql, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /original_channel_isolation_regression_passed/);
});

