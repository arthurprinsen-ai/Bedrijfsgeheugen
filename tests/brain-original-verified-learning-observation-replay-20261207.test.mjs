import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const baselineMigration=readFileSync(new URL('../supabase/migrations/20261109152945_original_social_provider_refresh_learning_v1.sql',import.meta.url),'utf8');
const functionSql=text=>{
  const match=text.match(/create or replace function public\.powerhouse_backfill_social_learning_applications_v1[\s\S]+?\$\$;/i);
  assert.ok(match,'The original producer function is required');
  return match[0];
};
const baselineFunction=functionSql(baselineMigration);
const candidateSql=readFileSync(new URL('../supabase/migrations/20261207093000_original_verified_learning_observation_replay_v1.sql',import.meta.url),'utf8');
const candidateFunction=functionSql(candidateSql);
const producerName='public.powerhouse_backfill_social_learning_applications_v1(timestamp with time zone)';
const pgliteModule=process.env.ORIGINAL_LEARNING_REPLAY_TEST_PGLITE_MODULE;

// Reuse the unchanged source authority predicates. Every post, application,
// event, metric, learning and date below is an isolated synthetic fixture.
const canonicalTenant=baselineFunction.match(/where a\.tenant_id='([^']+)'/)[1];
const canonicalOrganization=baselineFunction.match(/m\.metrics->>'provider_organization_urn'='([^']+)'/)[1];
const originalRole='ORIGINAL_EXPERIMENT_VARIANT_PROVIDER_PROVEN';
const pendingStatus='EXECUTED_PROVIDER_PROVEN_EFFECT_NOT_YET_MEASURED';
const publishedAt='2000-01-01T00:00:00Z';
const fixtureNow='2000-01-10T00:00:00Z';
const sourceQuality='PROVIDER_OBSERVED_LINKED';
const proofKind='EXACT_CANONICAL_LIVE_PROVEN_AUTHOR_AND_PROVIDER_ACCOUNT';

test('candidate changes only the original application eligibility predicate and preserves the existing execution authority',()=>{
  const before="      and a.application_role='ORIGINAL_EXPERIMENT_VARIANT_PROVIDER_PROVEN'\n";
  const after="      and p.published_at<=p_now-interval '24 hours'\n";
  for(const source of [baselineFunction,candidateFunction]){
    assert.equal(source.split(before).length,2);
    assert.equal(source.split(after).length,2);
  }
  assert.equal(candidateFunction.split(before)[0],baselineFunction.split(before)[0]);
  assert.equal(candidateFunction.split(after)[1],baselineFunction.split(after)[1]);
  const outsideFunction=candidateSql.replace(candidateFunction,'');
  const originalAcl=[
    `REVOKE ALL ON FUNCTION ${producerName} FROM PUBLIC, anon, authenticated;`,
    `GRANT EXECUTE ON FUNCTION ${producerName} TO service_role;`
  ];
  let outsideFunctionAndAcl=outsideFunction;
  for(const statement of originalAcl){
    assert.equal(outsideFunctionAndAcl.split(statement).length,2,'The original service-only ACL must be declared exactly once');
    outsideFunctionAndAcl=outsideFunctionAndAcl.replace(statement,'');
  }
  assert.doesNotMatch(outsideFunctionAndAcl,/\b(?:INSERT|UPDATE|DELETE|TRUNCATE|ALTER|GRANT|REVOKE)\b/i);
  assert.match(outsideFunction,/ORIGINAL_LEARNING_PRODUCER_REVIEW_BASE_CHANGED/);
  assert.match(outsideFunction,/ORIGINAL_LEARNING_PRODUCER_DEFINITION_MISMATCH/);
});

const schema=`
BEGIN;
SET LOCAL TIME ZONE 'UTC';
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE TABLE public.social_posts(
  tenant_id text,post_id text,learning_id text,platform text,channel_kind text,
  external_post_id text,published_at timestamptz,created_at timestamptz,
  PRIMARY KEY(tenant_id,post_id));
CREATE TABLE public.social_learnings(
  tenant_id text,learning_id text,fingerprint text,component_scope text,claim text,effect_metric text,
  effect_size numeric,sample_size integer,confidence numeric,status text,last_validated_at timestamptz,
  evidence_refs jsonb,baseline_definition text,evidence_window text,first_seen_at timestamptz,
  expires_or_review_at timestamptz,updated_at timestamptz,PRIMARY KEY(tenant_id,learning_id));
CREATE TABLE public.social_learning_applications(
  tenant_id text,application_id text,post_id text,learning_id text,decision_id text,applied_at timestamptz,
  application_role text,expected_effect numeric,actual_effect numeric,verification_status text,updated_at timestamptz,
  PRIMARY KEY(tenant_id,application_id));
CREATE TABLE public.powerhouse_content_artifacts(
  run_date date,channel text,status text,generation_evidence jsonb);
CREATE TABLE public.powerhouse_channel_decisions(
  run_date date,channel text,state text,delivery_ref text);
CREATE TABLE public.content_publication_obligations(
  publication_date date,channel text,tenant_id text,status text,live_proven_at timestamptz,
  external_id text,published_at timestamptz);
CREATE TABLE public.social_experiments(
  tenant_id text,experiment_id text,recipe jsonb,started_at timestamptz,status text);
CREATE TABLE public.social_metric_snapshots(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,tenant_id text,post_id text,observed_at timestamptz,
  source_event_id text,metrics jsonb,source text,data_quality text);
CREATE TABLE public.social_learning_evaluations(
  tenant_id text,evaluation_id text,post_id text,window_hours integer,observed_at timestamptz,
  metric_vector jsonb,cohort_size integer,evidence jsonb,PRIMARY KEY(tenant_id,evaluation_id));
CREATE FUNCTION public.fixture_preserve_verified_application() RETURNS trigger LANGUAGE plpgsql AS $guard$
BEGIN
  IF OLD.verification_status='VERIFIED' THEN RAISE EXCEPTION 'TEST_VERIFIED_APPLICATION_WRITE_FORBIDDEN'; END IF;
  RETURN NEW;
END;$guard$;
CREATE TRIGGER fixture_preserve_verified_application BEFORE UPDATE ON public.social_learning_applications
FOR EACH ROW EXECUTE FUNCTION public.fixture_preserve_verified_application();
CREATE FUNCTION public.fixture_preserve_proven_learning() RETURNS trigger LANGUAGE plpgsql AS $guard$
BEGIN
  IF OLD.status='PROVEN' THEN RAISE EXCEPTION 'TEST_PROVEN_LEARNING_WRITE_FORBIDDEN'; END IF;
  RETURN NEW;
END;$guard$;
CREATE TRIGGER fixture_preserve_proven_learning BEFORE UPDATE ON public.social_learnings
FOR EACH ROW EXECUTE FUNCTION public.fixture_preserve_proven_learning();
CREATE FUNCTION public.fixture_preserve_evaluation_receipt() RETURNS trigger LANGUAGE plpgsql AS $guard$
BEGIN RAISE EXCEPTION 'TEST_EXISTING_EVALUATION_WRITE_FORBIDDEN'; END;$guard$;
CREATE TRIGGER fixture_preserve_evaluation_receipt BEFORE UPDATE OR DELETE ON public.social_learning_evaluations
FOR EACH ROW EXECUTE FUNCTION public.fixture_preserve_evaluation_receipt();
`;

async function seedApplication(db,key,options={}){
  const tenant=options.tenant??canonicalTenant;
  const app={tenant,applicationId:`fixture-application-${key}`,postId:`fixture-post-${key}`,learningId:`fixture-learning-${key}`,
    providerPost:`urn:li:share:synthetic-${key}`};
  await db.query(`INSERT INTO public.social_posts(tenant_id,post_id,platform,channel_kind,external_post_id,published_at,created_at)
    VALUES($1,$2,$3,$4,$5,$6,$7)`,[tenant,app.postId,options.platform??'linkedin',options.channel??'linkedin_company',
    app.providerPost,options.publishedAt===null?null:(options.publishedAt??publishedAt),publishedAt]);
  await db.query(`INSERT INTO public.social_learnings(tenant_id,learning_id,fingerprint,component_scope,claim,effect_metric,
    effect_size,sample_size,confidence,status,last_validated_at,evidence_refs,baseline_definition,evidence_window,first_seen_at,expires_or_review_at,updated_at)
    VALUES($1,$2,$3,'fixture-component','Synthetic original claim','fixture-effect',0.25,7,0.8,$4,$5,'[]','Synthetic immutable baseline','fixture-window',$5,$6,$5)`,
    [tenant,app.learningId,`original-provider-variant:${app.learningId}`,options.learningStatus??'PROVEN',publishedAt,fixtureNow]);
  await db.query(`INSERT INTO public.social_learning_applications(tenant_id,application_id,post_id,learning_id,decision_id,applied_at,
    application_role,expected_effect,actual_effect,verification_status,updated_at)
    VALUES($1,$2,$3,$4,'fixture-original-decision',$5,$6,0.1,$7,$8,$5)`,
    [tenant,app.applicationId,app.postId,app.learningId,options.appliedAt??publishedAt,options.role??originalRole,
      Object.hasOwn(options,'actualEffect')?options.actualEffect:0,options.status??'VERIFIED']);
  return app;
}
async function seedObservation(db,app,event,options={}){
  const metrics={impressions:100,likes:2,comments:1,clicks:3,independent_proof:proofKind,
    provider_organization_urn:canonicalOrganization,provider_post_urn:app.providerPost,...options.metrics};
  await db.query(`INSERT INTO public.social_metric_snapshots(tenant_id,post_id,observed_at,source_event_id,metrics,source,data_quality)
    VALUES($1,$2,$3,$4,$5::jsonb,$6,$7)`,[app.tenant,app.postId,options.observedAt??'2000-01-03T00:00:00Z',event,
      JSON.stringify(metrics),options.source??'windsor-linkedin-company',options.dataQuality??sourceQuality]);
}
async function seedReceipt(db,app,event,evidenceEvent=event){
  await db.query(`INSERT INTO public.social_learning_evaluations(tenant_id,evaluation_id,post_id,window_hours,observed_at,metric_vector,cohort_size,evidence)
    VALUES($1,'original-variant-observation:'||md5($2||'|'||$3),$4,24,$5,'{"fixture":"original-immutable-receipt"}',1,
      jsonb_build_object('application_id',$2::text,'source_event_id',$6::text))`,
    [app.tenant,app.applicationId,event,app.postId,'2000-01-02T00:00:00Z',evidenceEvent]);
}
const callProducer=(db,now=fixtureNow)=>db.query('SELECT public.powerhouse_backfill_social_learning_applications_v1($1::timestamptz) AS affected',[now]);
const reset=db=>db.exec('TRUNCATE public.social_learning_evaluations,public.social_metric_snapshots,public.social_learning_applications,public.social_learnings,public.social_posts RESTART IDENTITY');
async function capture(db,app){
  const result=await db.query(`SELECT
    (SELECT to_jsonb(a) FROM public.social_learning_applications a WHERE tenant_id=$1 AND application_id=$2) AS application,
    (SELECT to_jsonb(l) FROM public.social_learnings l WHERE tenant_id=$1 AND learning_id=$3) AS learning,
    (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY evaluation_id),'[]') FROM public.social_learning_evaluations e
      WHERE tenant_id=$1 AND post_id=$4) AS evaluations`,[app.tenant,app.applicationId,app.learningId,app.postId]);
  return result.rows[0];
}

test('PostgreSQL 17 replays exact late observations after VERIFIED without changing effect, status or baseline',{
  skip:pgliteModule?false:'set ORIGINAL_LEARNING_REPLAY_TEST_PGLITE_MODULE to an isolated PGlite 0.3.14 module; skipped is not database proof'
},async t=>{
  const {PGlite}=await import(pathToFileURL(pgliteModule).href);
  const db=new PGlite();
  try{
    const version=(await db.query('SELECT version() AS version')).rows[0].version;
    assert.match(version,/PostgreSQL 17\./);t.diagnostic(version);
    await db.exec(schema+baselineFunction+`
      REVOKE ALL ON FUNCTION ${producerName} FROM PUBLIC,anon,authenticated;
      GRANT EXECUTE ON FUNCTION ${producerName} TO service_role;`);
    const baselineIdentity=(await db.query('SELECT md5(pg_get_functiondef($1::regprocedure)) AS md5',[producerName])).rows[0].md5;
    assert.equal(baselineIdentity,'2cf85a8ef15733ffa20fe3c87d531ae9','The actual original function must match its reviewed definition');

    const app=await seedApplication(db,'late');
    await seedObservation(db,app,'fixture-old-source',{observedAt:'2000-01-02T00:00:00Z'});
    await seedReceipt(db,app,'fixture-old-source');
    await seedObservation(db,app,'fixture-late-source');
    const before=await capture(db,app);
    await callProducer(db);
    assert.deepEqual(await capture(db,app),before,'Original VERIFIED/effect selector leaves the exact late source unprocessed');

    await db.exec(candidateSql.replace(/^begin;$/gmi,'').replace(/^commit;$/gmi,''));
    await callProducer(db);
    const after=await capture(db,app);
    assert.equal(after.evaluations.length,2,'A late exact provider source needs its own descriptive receipt even after VERIFIED');
    assert.deepEqual(after.application,before.application);
    assert.deepEqual(after.learning,before.learning);
    assert.deepEqual(after.evaluations.find(e=>e.evidence.source_event_id==='fixture-old-source'),before.evaluations[0]);
    const late=after.evaluations.find(e=>e.evidence.source_event_id==='fixture-late-source');
    assert.equal(late.evidence.application_id,app.applicationId);
    assert.equal(late.evidence.causal_improvement_verified,false);
    assert.equal(late.evidence.verified_control_group,false);
    assert.equal(late.metric_vector.metric_scope,'DESCRIPTIVE_EXPOSURE_NOT_CAUSAL_LIFT');
    assert.equal(late.cohort_size,1);
    assert.equal(late.window_hours,48);
    assert.equal((await callProducer(db)).rows[0].affected,0);
    assert.deepEqual(await capture(db,app),after,'Exact replay must not modify existing receipts or owner state');
    await db.exec(candidateSql.replace(/^begin;$/gmi,'').replace(/^commit;$/gmi,''));
    assert.deepEqual(await capture(db,app),after,'Exact repeated migration must preserve evidence and owner state');

    await reset(db);
    const testing=await seedApplication(db,'testing',{learningStatus:'TESTING'});
    await seedObservation(db,testing,'fixture-testing-source');
    const testingBefore=await capture(db,testing);
    await callProducer(db);
    const testingAfter=await capture(db,testing);
    assert.deepEqual(testingAfter.application,testingBefore.application);
    for(const field of ['status','effect_size','sample_size','confidence','baseline_definition','claim','evidence_window'])
      assert.deepEqual(testingAfter.learning[field],testingBefore.learning[field],field);
    assert.equal(testingAfter.learning.evidence_refs.length,1);
    assert.equal(testingAfter.learning.evidence_refs[0].provider_source_event_id,'fixture-testing-source');
    await callProducer(db);
    assert.deepEqual(await capture(db,testing),testingAfter);

    const rejected=[
      ['other-tenant',{tenant:'fixture-other-tenant'},{}],
      ['other-role',{role:'EXPLICIT_POST_LEARNING_LINEAGE'},{}],
      ['other-platform',{platform:'fixture-other-platform'},{}],
      ['other-channel',{channel:'linkedin_personal'},{}],
      ['unpublished',{publishedAt:null},{}],
      ['other-status',{status:'LINEAGE_VERIFIED',actualEffect:null},{}],
      ['nonverified-effect',{status:'PROVIDER_METRICS_OBSERVED_NO_CONTROL',actualEffect:0},{}],
      ['other-source',{}, {source:'fixture-other-provider'}],
      ['other-quality',{}, {dataQuality:'UNVERIFIED'}],
      ['missing-proof',{}, {metrics:{independent_proof:'PROVIDER_ACK_ONLY'}}],
      ['other-author',{}, {metrics:{provider_organization_urn:'urn:li:organization:synthetic-other'}}],
      ['other-provider-post',{}, {metrics:{provider_post_urn:'urn:li:share:synthetic-other'}}],
      ['string-metric',{}, {metrics:{impressions:'100'}}],
      ['null-metric',{}, {metrics:{impressions:null}}],
      ['negative-metric',{}, {metrics:{impressions:-1}}],
      ['excessive-metric',{}, {metrics:{impressions:1000000001}}],
      ['too-early',{}, {observedAt:'2000-01-01T23:59:59Z'}],
      ['too-late',{}, {observedAt:'2000-01-09T00:00:01Z'}],
      ['future',{}, {observedAt:'2000-01-03T00:06:00Z'},'2000-01-03T00:00:00Z'],
      ['missing-source-event',{}, {},fixtureNow,null]
    ];
    for(const [key,applicationOptions,observationOptions,now=fixtureNow,event=`fixture-source-${key}`] of rejected){
      await reset(db);
      const guarded=await seedApplication(db,key,applicationOptions);
      await seedObservation(db,guarded,event,observationOptions);
      const guardedBefore=await capture(db,guarded);
      await callProducer(db,now);
      assert.deepEqual(await capture(db,guarded),guardedBefore,`Original gate must reject ${key}`);
    }

    await reset(db);
    const boundary=await seedApplication(db,'time-boundaries');
    await seedObservation(db,boundary,'fixture-at-24h',{observedAt:'2000-01-02T00:00:00Z',metrics:{impressions:0}});
    await seedObservation(db,boundary,'fixture-at-8d',{observedAt:'2000-01-09T00:00:00Z',metrics:{impressions:1000000000}});
    await callProducer(db);
    const boundaryAfter=await capture(db,boundary);
    assert.equal(boundaryAfter.evaluations.length,2);
    assert.deepEqual(boundaryAfter.evaluations.map(e=>e.window_hours).sort((a,b)=>a-b),[24,72]);

    for(const status of [pendingStatus,'PROVIDER_METRICS_OBSERVED_LOW_EXPOSURE','PROVIDER_METRICS_OBSERVED_NO_CONTROL']){
      await reset(db);
      const legacy=await seedApplication(db,status,{status,actualEffect:null});
      await seedObservation(db,legacy,'fixture-existing-eligible-source');
      await callProducer(db);
      const result=await capture(db,legacy);
      assert.equal(result.evaluations.length,1);
      assert.equal(result.application.actual_effect,null);
      assert.equal(result.application.verification_status,status===pendingStatus?'PROVIDER_METRICS_OBSERVED_NO_CONTROL':status);
    }

    await reset(db);
    const conflict=await seedApplication(db,'immutable-conflict');
    await seedObservation(db,conflict,'fixture-new-event');
    await seedReceipt(db,conflict,'fixture-new-event','fixture-different-event');
    const conflictBefore=await capture(db,conflict);
    assert.equal((await callProducer(db)).rows[0].affected,0);
    assert.deepEqual(await capture(db,conflict),conflictBefore,'A conflicting existing receipt must not be rewritten into an ACK');

    await reset(db);
    for(let i=0;i<6;i++){
      const bounded=await seedApplication(db,`bounded-${i}`,{appliedAt:`2000-01-01T00:00:0${i}Z`});
      for(let j=0;j<5;j++)await seedObservation(db,bounded,`fixture-bounded-${i}-${j}`,{observedAt:`2000-01-02T0${j}:00:00Z`});
    }
    await callProducer(db);
    const firstCounts=(await db.query('SELECT count(*)::int AS total FROM public.social_learning_evaluations')).rows[0].total;
    assert.equal(firstCounts,20,'Original total limit remains 20 selected source rows');
    const groups=(await db.query(`SELECT evidence->>'application_id' AS app,count(*)::int AS count FROM public.social_learning_evaluations GROUP BY 1`)).rows;
    assert.ok(groups.every(row=>row.count<=4),'Original per-application limit remains four observations');
    await callProducer(db);await callProducer(db);
    assert.equal((await db.query('SELECT count(*)::int AS total FROM public.social_learning_evaluations')).rows[0].total,30);
    assert.equal((await callProducer(db)).rows[0].affected,0);
    const acl=(await db.query(`SELECT has_function_privilege('anon',$1,'execute') AS anon,
      has_function_privilege('authenticated',$1,'execute') AS authenticated,
      has_function_privilege('service_role',$1,'execute') AS service_role`,[producerName])).rows[0];
    assert.deepEqual(acl,{anon:false,authenticated:false,service_role:true});
    await db.exec('SAVEPOINT original_producer_identity');
    await db.exec(candidateFunction.replace('declare\n','declare\n  -- Synthetic unexpected source revision.\n'));
    await assert.rejects(db.exec(candidateSql.replace(/^begin;$/gmi,'').replace(/^commit;$/gmi,'')),
      /ORIGINAL_LEARNING_PRODUCER_REVIEW_BASE_CHANGED/);
    await db.exec('ROLLBACK TO SAVEPOINT original_producer_identity');
    await db.exec('ROLLBACK');
  }finally{await db.close();}
});
