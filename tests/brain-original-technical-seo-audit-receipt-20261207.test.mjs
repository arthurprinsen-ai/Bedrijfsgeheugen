import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';

const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261207110000_original_technical_seo_audit_receipt_v1.sql');
const names={
  writer:'public.powerhouse_record_evidence_source_observation_v1(text,text,text,timestamp with time zone,jsonb)',
  archive:'public.powerhouse_daily_source_archive_v1(date)',
  consumer:'public.powerhouse_daily_source_consume_v1(date)',
  heartbeat:'public.powerhouse_commercial_intelligence_heartbeat_v1(date)'
};
const expectedBaseline={
  [names.writer]:'d57b009e8b997de2363ba1d765dc2dd3',
  [names.archive]:'947e055cba9ebcec551c40d1596b1829',
  [names.consumer]:'eae40a668faf80db31769c1e082b565b',
  [names.heartbeat]:'c045412caab1105542340ac19bfe1681'
};
function originalFunction(source,name){
  const found=source.match(new RegExp(`create or replace function public\\.${name}\\b[\\s\\S]+?as (\\$[a-z_]*\\$)[\\s\\S]+?\\1\\s*;`,'i'));
  assert.ok(found,`Original canonical function ${name} is required`);
  return found[0];
}
const originalWriter=originalFunction(read('supabase/migrations/20260915194309_powerhouse_evidence_coverage_reconciliation_v1.sql'),'powerhouse_record_evidence_source_observation_v1');
const originalArchive=originalFunction(read('supabase/migrations/20261112194500_original_growth_source_revision_identity_fix_v1.sql'),'powerhouse_daily_source_archive_v1');
const originalConsumer=originalFunction(read('supabase/migrations/20261205075100_original_late_growth_source_receipt_v1.sql'),'powerhouse_daily_source_consume_v1');
const originalHeartbeat=originalFunction(read('supabase/migrations/20261114161000_original_daily_mira_email_heartbeat_handoff_v1.sql'),'powerhouse_commercial_intelligence_heartbeat_v1');

test('the receipt migration changes only the existing writer and existing technical archive branch',()=>{
  assert.deepEqual([...migration.matchAll(/CREATE OR REPLACE FUNCTION public\.(\w+)/gi)].map(m=>m[1]),['powerhouse_record_evidence_source_observation_v1']);
  const sameAcl=[`REVOKE ALL ON FUNCTION ${names.writer} FROM PUBLIC, anon, authenticated;`,`GRANT EXECUTE ON FUNCTION ${names.writer} TO service_role;`];
  let withoutAcl=migration;
  for(const statement of sameAcl){assert.equal(withoutAcl.split(statement).length,2);withoutAcl=withoutAcl.replace(statement,'');}
  assert.doesNotMatch(withoutAcl,/\b(?:CREATE TABLE|CREATE TRIGGER|CREATE POLICY|ALTER ROLE|ALTER TABLE|GRANT|REVOKE|cron\.)\b/i);
  for(const name of ['powerhouse_daily_source_consume_v1','powerhouse_commercial_intelligence_heartbeat_v1'])
    assert.doesNotMatch(migration,new RegExp(`(?:CREATE OR REPLACE|ALTER|DROP) FUNCTION public\\.${name}\\b`,'i'));
  assert.equal((migration.match(/SELECT 'technical_seo_audit',/g)||[]).length,2,'Only the before/after branch anchors are embedded');
});

const modulePath=process.env.ORIGINAL_TECHNICAL_SEO_AUDIT_TEST_PGLITE_MODULE;
const databaseUrl=process.env.ORIGINAL_TECHNICAL_AUDIT_TEST_DATABASE_URL;
const requirePostgres=process.env.ORIGINAL_TECHNICAL_SEO_AUDIT_REQUIRE_POSTGRES==='1'
  || ['HISTORICAL_REPLAY','SHADOW','CANARY'].includes(process.env.POWERHOUSE_LEARNING_EVAL_MODE);
const pgConfigured=Boolean(modulePath||databaseUrl);

async function openDatabase(){
  if(modulePath){
    const {PGlite}=await import(pathToFileURL(modulePath).href);
    return await PGlite.create();
  }
  const service=new URL(databaseUrl);
  assert.ok(['postgres:','postgresql:'].includes(service.protocol));
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(service.hostname),'PostgreSQL regressions may use only the existing local CI service');
  const dbName=`technical_seo_receipt_${randomBytes(8).toString('hex')}`;
  const command=url=>['-X','--no-psqlrc','--quiet','--tuples-only','--no-align','--set=ON_ERROR_STOP=1','--dbname',url];
  const run=(url,sql)=>{
    try{return execFileSync('psql',command(url),{input:sql,encoding:'utf8',stdio:['pipe','pipe','pipe'],maxBuffer:4*1024*1024}).trim();}
    catch(error){throw new Error(String(error.stderr||'Local PostgreSQL command failed'));}
  };
  run(service.href,`CREATE DATABASE ${dbName} TEMPLATE template0;`);
  const isolated=new URL(service);isolated.pathname=`/${dbName}`;
  const literal=value=>value===null?'NULL':typeof value==='number'?String(value):typeof value==='boolean'?String(value):`'${String(value).replaceAll("'","''")}'`;
  return {
    async exec(sql){run(isolated.href,sql);},
    async query(sql,args=[]){
      const statement=sql.replace(/\$(\d+)\b/g,(_,number)=>literal(args[Number(number)-1])).replace(/;\s*$/,'');
      try{
        const sql=`SELECT coalesce(json_agg(receipt_query),'[]'::json) FROM (${statement}) receipt_query;`;
        const {stdout}=await promisify(execFile)('psql',[...command(isolated.href),'--command',sql],{encoding:'utf8',maxBuffer:4*1024*1024});
        return {rows:JSON.parse(stdout.trim()||'[]')};
      }catch(error){throw new Error(String(error.stderr||'Local PostgreSQL query failed'));}
    },
    async close(){run(service.href,`DROP DATABASE ${dbName};`);}
  };
}

const fixtureSchema=`
DO $roles$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role; END IF;
END $roles$;
CREATE TABLE public.brain_obligations(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),obligation_type text,capability_id text,business_entity text,
 business_period text,business_timezone text,payload_sha256 text,change_id text,owner text,state text,
 evidence jsonb,created_at timestamptz,updated_at timestamptz,version int,
 UNIQUE(obligation_type,capability_id,business_entity,business_period,business_timezone));
CREATE TABLE public.powerhouse_growth_source_daily_v1(
 tenant_id text,metric_date date,source_key text,metrics jsonb,evidence jsonb,
 source_observed_at timestamptz,checked_at timestamptz,quality text,
 PRIMARY KEY(tenant_id,metric_date,source_key));
CREATE TABLE public.powerhouse_runtime_events(
 dedupe_key text PRIMARY KEY,event_type text,source text,subject_key text,channel text,
 occurred_at timestamptz,evidence jsonb,context jsonb,state text,data_quality text,confidence numeric,updated_at timestamptz);
CREATE TABLE public.powerhouse_seo_keyword_intelligence_v1(
 tenant_id text,keyword text,locale text,market text,search_volume numeric,canonical_owner text,observed_at timestamptz);
CREATE TABLE public.growth_page_daily(
 day date,canonical text,page_views int,cta_clicks int,leads int,qualified_leads int,won_orders int,updated_at timestamptz);
CREATE TABLE public.content_publication_obligations(
 tenant_id text,channel text,publication_date date,content_id text,status text,live_proven_at timestamptz,
 canonical_url text,external_id text,updated_at timestamptz);
CREATE TABLE public.powerhouse_content_recommendations(recommendation_id uuid,run_date date,status text,updated_at timestamptz);
CREATE TABLE public.social_posts(tenant_id text,post_id text,external_post_id text,published_at timestamptz,channel_kind text);
CREATE TABLE public.social_metric_snapshots(tenant_id text,post_id text,data_quality text,metrics jsonb,observed_at timestamptz,source_event_id text);
CREATE TABLE public.bg_gezondheid(onderdeel text,gemeten_op timestamptz,status text);
CREATE FUNCTION public.fixture_original_identity_guard() RETURNS trigger LANGUAGE plpgsql AS $guard$
BEGIN
 IF NEW.payload_sha256 IS DISTINCT FROM OLD.payload_sha256 THEN RAISE EXCEPTION 'SYNTHETIC_IMMUTABLE_OBLIGATION_IDENTITY_CHANGED'; END IF;
 RETURN NEW;
END $guard$;
CREATE TRIGGER fixture_original_identity_guard BEFORE UPDATE ON public.brain_obligations
 FOR EACH ROW EXECUTE FUNCTION public.fixture_original_identity_guard();
`;

async function prepare(db){
  await db.exec(fixtureSchema);
  const sourceTables=read('supabase/migrations/20260915193501_powerhouse_evidence_source_coverage_and_full_cycle_proof_v1.sql');
  await db.exec(sourceTables.slice(0,sourceTables.indexOf('insert into public.powerhouse_evidence_sources')));
  await db.exec(read('supabase/migrations/20260915194953_powerhouse_evidence_observation_integrity_v1.sql'));
  await db.exec(`${originalWriter}\n${originalArchive}\n${originalConsumer}\n${originalHeartbeat}`);
  for(const name of Object.values(names))await db.exec(`REVOKE ALL ON FUNCTION ${name} FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION ${name} TO service_role;`);
  await db.exec(`INSERT INTO public.powerhouse_evidence_sources(source_key,source_class,required,writer_contract,owner_component) VALUES
    ('seo-opportunity-intelligence','projection',false,'powerhouse-seo-opportunity-resolver-v1','powerhouse-seo-opportunity-resolver'),
    ('fixture_other_source','fixture',false,'fixture-writer','fixture-owner');`);
  for(const path of [
    'supabase/migrations/20261112203000_original_seo_keyword_tenant_alignment_v1.sql',
    'supabase/migrations/20261112214500_original_seo_derived_brain_manifest_handoff_v1.sql',
    'supabase/migrations/20261112230000_original_seo_daily_archive_cardinality_guard_v1.sql'
  ])await db.exec(read(path));
}

const sourceStaticKeys=['ai_content_recommendations','blog_publication','dataforseo_provider_activity','external_intelligence',
  'ga4','instagram','linkedin','linkedin_company_account_provider','posts_publication_and_metrics','revenue_goal',
  'search_console','seo_keyword_provider','seo_opportunity_intelligence','technical_seo_audit','website_interactions','website_page_cro'];
const otherStaticKeys=['ga4','instagram','linkedin','linkedin_company_account_provider','revenue_goal','search_console','website_interactions'];
const syntheticPostKeys=Array.from({length:13},(_,i)=>`linkedin_company_post:urn:li:share:synthetic-${i+1}`);
const sourceKeys=[...sourceStaticKeys,...syntheticPostKeys].sort();
const checker='a'.repeat(40),release='b'.repeat(40);
function receipt(run,completedAt,{missing=false,red=false,attempt=1}={}){
  const complete=new Date(completedAt);
  const before=offset=>new Date(complete.getTime()-offset).toISOString();
  const sourceTime=complete.toISOString();
  const snapshot={commit_ref:release,deploy_id:'synthetic-production-deploy',context:'production',contract:'BRAIN-DELIVERY-v2',production_authority:'BG169'};
  const evidence={
    contract:'original-technical-seo-audit-receipt-v1',tenant_id:'bedrijfsgeheugen',source_key:'technical_seo_audit',
    owner_component:'existing Powerhouse SEO Order Engine / BG169',writer_contract:'canonical-brand-shell-live-readback-v1',source_observed_at:sourceTime,
    provenance:{authority:'growth-datahub-ingest:technical_seo_audit_receipt_v1',oidc_verified:true,native_artifact_verified:!missing,native_artifact_absence_verified:missing,native_job_verified:true,
      oidc_issuer:'https://token.actions.githubusercontent.com',oidc_audience:'bedrijfsgeheugen-canonical-technical-seo-audit-v1',
      oidc_subject:'repo:arthurprinsen-ai@236997948/Bedrijfsgeheugen@1303700955:ref:refs/heads/main',
      repository:'arthurprinsen-ai/Bedrijfsgeheugen',repository_id:'1303700955',repository_owner_id:'236997948',
      workflow_ref:'arthurprinsen-ai/Bedrijfsgeheugen/.github/workflows/canonical-brand-shell-live-readback.yml@refs/heads/main',
      ref:'refs/heads/main',event_name:'workflow_dispatch',run_id:String(run),run_attempt:attempt,sha:checker,workflow_sha:checker},
    artifact:missing?{present:false,name:`sitewide-seo-health-production-${checker}-${run}-${attempt}`,absence_verified:true,
      absence_source:'GITHUB_NATIVE_RUN_ARTIFACT_LIST',list_complete:true,list_total_count:0}:{
      present:true,id:String(100000+Number(run)),name:`sitewide-seo-health-production-${checker}-${run}-${attempt}`,
      zip_sha256:'d'.repeat(64),native_digest:`sha256:${'d'.repeat(64)}`,size_in_bytes:1234,
      report_path:'sitewide-seo-health-report.json',report_sha256:'c'.repeat(64),report_bytes:2345,created_at:before(60000)},
    audit_job:{id:String(200000+Number(run)),name:'production-readback',run_id:String(run),run_attempt:attempt,head_sha:checker,status:'completed',
      conclusion:red||missing?'failure':'success',started_at:before(600000),completed_at:sourceTime,
      required_steps:{runtime_identity:'success',production_contract:'success',browser_audit:red||missing?'failure':'success',visual_regression:'success',report_context:'success',report_upload:missing?null:'success'}},
    report:missing?null:{version:'sitewide-seo-health-v2-20261124',checked_at_utc:before(120000),source:'https://www.bedrijfsgeheugen.nl',source_sha:checker,release_sha:release,
      status:red?'TECHNICAL_ERRORS_FOUND':'NO_ERRORS_IN_IMPLEMENTED_RULES',on_page_status:red?'TECHNICAL_ERRORS_FOUND':'NO_ERRORS_IN_IMPLEMENTED_RULES',coverage_complete:true,
      pages:{expected:2,scanned:2,error_free:red?1:2,with_errors:red?1:0,missing_count:0,unexpected_count:0,duplicate_sitemap:0,duplicate_observations:0},
      issue_counts:{ERROR:red?1:0,WARNING:2,NOTICE:3},browser:{status:red?'FAILED':'PASSED',expected_checks:6,observed_checks:6,coverage_complete:true,missing_count:0,unexpected_count:0,duplicate_observations:0,failure_count:red?1:0},
      production_identity:{scope:'CANONICAL_PRODUCTION',status:'MATCHED',expected_sha:release,observed_shas:[release],missing_marker_count:0}},
    production:missing?{before:null,after:null,current:null,stable:false}:{before:snapshot,after:snapshot,current:snapshot,stable:true},
    acceptance:{passed:!red&&!missing,quality:red||missing?'MISSING_PASSING_TECHNICAL_AUDIT_PROOF':'INDEPENDENT_TECHNICAL_AUDIT_PROVEN',reason_codes:missing?['MISSING_REPORT']:red?['BROWSER_AUDIT_INCOMPLETE_OR_FAILED','TECHNICAL_AUDIT_NOT_PASSING']:[]}
  };
  return {source:'technical_seo_audit',key:`technical-seo-audit:1303700955:${run}:${attempt}`,event:`github-actions:1303700955:${run}:${attempt}`,at:sourceTime,evidence};
}
async function writeReceipt(db,row){return (await db.query('SELECT public.powerhouse_record_evidence_source_observation_v1($1,$2,$3,$4::timestamptz,$5::jsonb)::text AS id',[row.source,row.key,row.event,row.at,JSON.stringify(row.evidence)])).rows[0].id;}
async function observation(db,key){return (await db.query(`SELECT to_jsonb(o)||jsonb_build_object('physical_tuple',o.ctid::text) AS value FROM public.powerhouse_evidence_source_observations o WHERE dedupe_key=$1`,[key])).rows[0]?.value;}
async function definitions(db){return (await db.query(`SELECT 'public.'||p.oid::regprocedure::text AS signature,md5(pg_get_functiondef(p.oid)) AS md5,
 pg_get_userbyid(p.proowner) AS owner,p.proacl::text AS acl,p.proconfig,p.prosecdef,pg_get_functiondef(p.oid) AS definition
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN
 ('powerhouse_record_evidence_source_observation_v1','powerhouse_daily_source_archive_v1','powerhouse_daily_source_consume_v1','powerhouse_commercial_intelligence_heartbeat_v1') ORDER BY p.proname`)).rows;}
async function seedDaily(db,day){
  // Only test data is inserted: the actual archive supplies its nine original keys.
  for(const [index,key] of [...otherStaticKeys,...syntheticPostKeys].entries())await db.exec(`INSERT INTO public.powerhouse_growth_source_daily_v1
    (tenant_id,metric_date,source_key,metrics,evidence,source_observed_at,checked_at,quality)
    VALUES('bedrijfsgeheugen','${day}','${key}','{"synthetic_existing_source":${index}}','{"authority":"synthetic-original-source","source_revision":"fixture-${index}"}',
    '${day}T08:00:00Z','${day}T08:00:00Z','OBSERVED');`);
}
async function archive(db,day){return (await db.query('SELECT public.powerhouse_daily_source_archive_v1($1::date) AS result',[day])).rows[0].result;}
async function daily(db,day){return (await db.query(`SELECT to_jsonb(d)-'checked_at' AS value FROM public.powerhouse_growth_source_daily_v1 d WHERE tenant_id='bedrijfsgeheugen' AND metric_date=$1::date ORDER BY source_key`,[day])).rows.map(r=>r.value);}
async function brain(db,day){return (await db.query(`SELECT to_jsonb(b) AS value FROM public.brain_obligations b WHERE business_period=$1`,[day])).rows[0].value;}

test('original technical audit receipt PostgreSQL authority, immutable replay and daily source preservation',
  {skip:!pgConfigured&&!requirePostgres},async t=>{
  assert.ok(pgConfigured,'PostgreSQL evaluation requires ORIGINAL_TECHNICAL_AUDIT_TEST_DATABASE_URL or an explicit local PGlite module');
  const db=await openDatabase();
  try{
    const version=(await db.query(`SELECT current_setting('server_version_num')::int AS version`)).rows[0].version;
    assert.ok(version>=170000&&version<180000,'Execute against the existing PostgreSQL 17 contract');
    await prepare(db);
    const baseline=await definitions(db);
    assert.deepEqual(Object.fromEntries(baseline.map(r=>[r.signature,r.md5])),expectedBaseline,'The actual public migration layers must reproduce all four native baseline definitions');
    const day=(await db.query(`SELECT ((now() AT TIME ZONE 'Europe/Amsterdam')::date-1)::text AS day`)).rows[0].day;
    await seedDaily(db,day);
    const beforeArchive=await archive(db,day);
    const beforeDaily=await daily(db,day);
    assert.equal(beforeArchive.source_count,29);
    assert.deepEqual(beforeDaily.map(r=>r.source_key),sourceKeys);
    assert.equal(beforeDaily.find(r=>r.source_key==='technical_seo_audit').quality,'MISSING_INDEPENDENT_TECHNICAL_AUDIT_PROOF');

    await t.test('conflicting registry authority aborts without overwriting existing ownership',async()=>{
      await db.exec(`INSERT INTO public.powerhouse_evidence_sources(source_key,source_class,required,writer_contract,owner_component) VALUES('technical_seo_audit','technical_audit',false,'fixture-wrong-writer','fixture-owner');`);
      await assert.rejects(db.exec(migration),/TECHNICAL_SEO_AUDIT_OWNER_BINDING_CONFLICT/);
      await db.exec('ROLLBACK');
      assert.deepEqual(await definitions(db),baseline);
      assert.equal((await db.query(`SELECT writer_contract FROM public.powerhouse_evidence_sources WHERE source_key='technical_seo_audit'`)).rows[0].writer_contract,'fixture-wrong-writer');
      await db.exec(`DELETE FROM public.powerhouse_evidence_sources WHERE source_key='technical_seo_audit';`);
    });
    await t.test('unknown original source definition fails closed before registry mutation',async()=>{
      await db.exec(originalWriter.replace('declare v_id uuid;','declare v_id uuid; -- synthetic concurrent source change'));
      await assert.rejects(db.exec(migration),/TECHNICAL_SEO_AUDIT_REVIEW_BASE_CHANGED/);
      await db.exec('ROLLBACK');await db.exec(originalWriter);
      assert.deepEqual(await definitions(db),baseline);
      assert.equal((await db.query(`SELECT count(*)::int AS n FROM public.powerhouse_evidence_sources WHERE source_key='technical_seo_audit'`)).rows[0].n,0);
    });
    await db.exec(migration);
    const candidate=await definitions(db);
    const tableAuthority=(await db.query(`SELECT relname,relrowsecurity,relacl::text AS acl FROM pg_class WHERE relname IN ('powerhouse_evidence_sources','powerhouse_evidence_source_observations') ORDER BY relname`)).rows;
    await t.test('same migration replay preserves source, owner, ACL, RLS and unchanged consumers',async()=>{
      await db.exec(migration);
      assert.deepEqual(await definitions(db),candidate);
      for(const row of candidate){
        const old=baseline.find(r=>r.signature===row.signature);
        for(const key of ['owner','acl','proconfig','prosecdef'])assert.deepEqual(row[key],old[key]);
        if([names.consumer,names.heartbeat].includes(row.signature))assert.deepEqual(row,old);
      }
      const archiveBefore=baseline.find(r=>r.signature===names.archive).definition;
      const archiveAfter=candidate.find(r=>r.signature===names.archive).definition;
      for(const source of [archiveBefore,archiveAfter])assert.equal(source.split(" SELECT 'technical_seo_audit',").length,2);
      assert.equal(archiveBefore.split(" SELECT 'technical_seo_audit',")[0],archiveAfter.split(" SELECT 'technical_seo_audit',")[0]);
      assert.equal(archiveBefore.split('\n ), inserted AS (')[1],archiveAfter.split('\n ), inserted AS (')[1],
        'Original cardinality, immutable identity, revision and late-source receipt code stays byte-identical');
      assert.deepEqual((await db.query(`SELECT relname,relrowsecurity,relacl::text AS acl FROM pg_class WHERE relname IN ('powerhouse_evidence_sources','powerhouse_evidence_source_observations') ORDER BY relname`)).rows,tableAuthority);
    });
    await db.exec(`CREATE FUNCTION public.fixture_reject_technical_receipt_update() RETURNS trigger LANGUAGE plpgsql AS $fixture$
      BEGIN IF OLD.source_key='technical_seo_audit' THEN RAISE EXCEPTION 'SYNTHETIC_IMMUTABLE_RECEIPT_WAS_UPDATED'; END IF; RETURN NEW; END $fixture$;
      CREATE TRIGGER fixture_reject_technical_receipt_update BEFORE UPDATE ON public.powerhouse_evidence_source_observations FOR EACH ROW EXECUTE FUNCTION public.fixture_reject_technical_receipt_update();`);
    const good=receipt(31001,`${day}T12:00:00Z`);
    await t.test('service-only RPC accepts a complete source while separating checker and production SHAs',async()=>{
      const grants=(await db.query(`SELECT has_function_privilege('anon',$1,'EXECUTE') AS anon,has_function_privilege('authenticated',$1,'EXECUTE') AS authenticated,has_function_privilege('service_role',$1,'EXECUTE') AS service_role`,[names.writer])).rows[0];
      assert.deepEqual(grants,{anon:false,authenticated:false,service_role:true});
      for(const role of ['anon','authenticated']){
        await assert.rejects(db.exec(`SET ROLE ${role};SELECT public.powerhouse_record_evidence_source_observation_v1('technical_seo_audit','invalid');`),/permission denied/i);
        await db.exec('RESET ROLE');
      }
      assert.notEqual(good.evidence.report.source_sha,good.evidence.report.release_sha);
      const quoted=value=>`'${String(value).replaceAll("'","''")}'`;
      await db.exec(`SET ROLE service_role;SELECT public.powerhouse_record_evidence_source_observation_v1(
        ${quoted(good.source)},${quoted(good.key)},${quoted(good.event)},${quoted(good.at)}::timestamptz,${quoted(JSON.stringify(good.evidence))}::jsonb);RESET ROLE;`);
      assert.ok((await observation(db,good.key)).observation_id);
    });
    await t.test('exact receipt replay returns the same row without any UPDATE',async()=>{
      const before=await observation(db,good.key);
      const id=await writeReceipt(db,structuredClone(good));
      assert.equal(id,before.observation_id);
      assert.deepEqual(await observation(db,good.key),before);
    });
    await t.test('changed artifact, report, job, outcome or observation time cannot reuse an immutable key',async()=>{
      const before=await observation(db,good.key);
      const changes=[
        r=>r.evidence.artifact.id='999901',r=>{r.evidence.artifact.zip_sha256='e'.repeat(64);r.evidence.artifact.native_digest=`sha256:${'e'.repeat(64)}`;},
        r=>r.evidence.artifact.report_sha256='e'.repeat(64),r=>r.evidence.audit_job.id='999902',
        r=>{r.at=new Date(Date.parse(r.at)+1000).toISOString();r.evidence.source_observed_at=r.at;r.evidence.audit_job.completed_at=r.at;},
        r=>{r.evidence.acceptance={passed:false,quality:'MISSING_PASSING_TECHNICAL_AUDIT_PROOF',reason_codes:['AUDIT_JOB_NOT_SUCCESSFUL']};r.evidence.audit_job.conclusion='failure';}
      ];
      for(const change of changes){const changed=structuredClone(good);change(changed);await assert.rejects(writeReceipt(db,changed),/TECHNICAL_SEO_AUDIT_IMMUTABLE_RECEIPT_CONFLICT/);assert.deepEqual(await observation(db,good.key),before);}
    });
    await t.test('generic source cannot create or merge a reserved technical audit key',async()=>{
      const before=await observation(db,good.key);
      for(const key of [good.key,'technical-seo-audit:1303700955:99999:1'])await assert.rejects(writeReceipt(db,{...good,source:'fixture_other_source',key}),/TECHNICAL_SEO_AUDIT_NAMESPACE_RESERVED/);
      assert.deepEqual(await observation(db,good.key),before);
    });
    await t.test('concurrent original-writer requests converge on one immutable row and reject conflicting evidence',async()=>{
      // The native psql adapter opens independent PostgreSQL sessions. PGlite
      // executes the same SQL semantics in its single local backend.
      const identical=receipt(31002,`${day}T11:01:00Z`);
      const ids=await Promise.all([writeReceipt(db,identical),writeReceipt(db,structuredClone(identical))]);
      assert.equal(ids[0],ids[1]);
      const first=receipt(31003,`${day}T11:02:00Z`),conflict=structuredClone(first);
      conflict.evidence.artifact.report_sha256='e'.repeat(64);
      const outcomes=await Promise.allSettled([writeReceipt(db,first),writeReceipt(db,conflict)]);
      assert.equal(outcomes.filter(r=>r.status==='fulfilled').length,1);
      const failure=outcomes.find(r=>r.status==='rejected');
      assert.match(String(failure.reason),/TECHNICAL_SEO_AUDIT_IMMUTABLE_RECEIPT_CONFLICT/);
      const row=await observation(db,first.key);
      assert.ok([first.evidence.artifact.report_sha256,conflict.evidence.artifact.report_sha256].includes(row.evidence.artifact.report_sha256));
    });
    await t.test('other registered sources retain the original generic merge, latest time and event identity',async()=>{
      const first={source:'fixture_other_source',key:'synthetic-generic:1',event:'original-event',at:`${day}T09:00:00Z`,evidence:{first:true,shared:'before'}};
      const id=await writeReceipt(db,first);
      assert.equal(await writeReceipt(db,{...first,event:'later-event',at:`${day}T08:00:00Z`,evidence:{second:true,shared:'after'}}),id);
      const row=await observation(db,first.key);
      assert.deepEqual(row.evidence,{first:true,second:true,shared:'after'});
      assert.equal(row.external_event_id,'original-event');
      assert.equal(Date.parse(row.observed_at),Date.parse(first.at));
    });
    await t.test('forged authority, identity, report coverage, native absence and positive proof are rejected',async()=>{
      const mutations=[
        r=>r.evidence.owner_component='other-owner',r=>r.evidence.writer_contract='other-writer',r=>r.evidence.tenant_id='other',
        r=>r.evidence.provenance.oidc_verified=false,r=>r.evidence.provenance.native_job_verified=false,
        r=>r.evidence.provenance.oidc_subject='other',r=>r.evidence.provenance.oidc_audience='other',
        r=>r.evidence.provenance.repository_id='999',r=>r.evidence.provenance.repository_owner_id='999',
        r=>r.evidence.provenance.ref='refs/pull/1/merge',r=>r.evidence.provenance.event_name='pull_request',
        r=>r.evidence.provenance.workflow_ref='other-workflow',r=>r.evidence.audit_job.head_sha='c'.repeat(40),
        r=>r.evidence.audit_job.run_attempt=2,r=>r.evidence.audit_job.status='in_progress',
        r=>r.evidence.artifact.native_digest=`sha256:${'e'.repeat(64)}`,r=>r.evidence.artifact.report_path='../report.json',
        r=>r.evidence.artifact.size_in_bytes=4194305,r=>r.evidence.artifact.created_at=`${day}T23:00:00Z`,
        r=>r.evidence.report.checked_at_utc=`${day}T00:00:00Z`,r=>r.evidence.report.pages.expected=null,
        r=>r.evidence.report.pages.scanned=1,r=>r.evidence.report.pages.duplicate_observations=1,
        r=>r.evidence.report.issue_counts.ERROR=1,r=>r.evidence.report.browser.failure_count=1,
        r=>r.evidence.report.browser.expected_checks=7,r=>r.evidence.report.source_sha='UNKNOWN',
        r=>r.evidence.report.production_identity.scope='PREVIEW',r=>r.evidence.report.production_identity.observed_shas.push('c'.repeat(40)),
        r=>r.evidence.production.current={...r.evidence.production.current,deploy_id:'different-deploy'},
        r=>r.evidence.audit_job.required_steps.report_upload=null
      ];
      for(const mutate of mutations){const row=receipt(32001,`${day}T12:30:00Z`);mutate(row);await assert.rejects(writeReceipt(db,row),/TECHNICAL_SEO_AUDIT_/);assert.equal(await observation(db,row.key),undefined);}
      const absent=receipt(32002,`${day}T12:30:00Z`,{missing:true});absent.evidence.artifact.list_complete=false;
      await assert.rejects(writeReceipt(db,absent),/TECHNICAL_SEO_AUDIT_ABSENCE_BINDING_INVALID/);
    });
    await t.test('archive retains exactly 29 existing keys and changes only the technical source facts',async()=>{
      const result=await archive(db,day),after=await daily(db,day);
      assert.equal(result.source_count,29);assert.deepEqual(after.map(r=>r.source_key),sourceKeys);
      assert.deepEqual(after.filter(r=>r.source_key!=='technical_seo_audit'),beforeDaily.filter(r=>r.source_key!=='technical_seo_audit'));
      const row=after.find(r=>r.source_key==='technical_seo_audit');
      assert.equal(row.quality,'INDEPENDENT_TECHNICAL_AUDIT_PROVEN');
      assert.deepEqual(row.evidence.original_receipt,good.evidence);
      assert.equal(Date.parse(row.source_observed_at),Date.parse(good.at));
      assert.notEqual(result.source_revision,beforeArchive.source_revision);
      const before=await brain(db,day);await archive(db,day);assert.deepEqual(await brain(db,day),before,'Same source facts preserve the original obligation revision');
    });
    await t.test('original consumer ACK binds exact revision and newer red evidence resets only that mutable receipt',async()=>{
      const response=(await db.query('SELECT public.powerhouse_daily_source_consume_v1($1::date) AS result',[day])).rows[0].result;
      assert.equal(response.consumer_accepted,true);
      const ack=await brain(db,day);assert.equal(ack.evidence.consumer_ack.accepted,true);
      const bad=receipt(33001,`${day}T13:00:00Z`,{red:true});await writeReceipt(db,bad);await archive(db,day);
      const after=await brain(db,day),row=(await daily(db,day)).find(r=>r.source_key==='technical_seo_audit');
      assert.equal(row.quality,'MISSING_PASSING_TECHNICAL_AUDIT_PROOF');assert.equal(row.metrics.issue_counts.ERROR,1);
      assert.equal(row.evidence.original_receipt.audit_job.run_id,'33001');
      assert.equal(after.payload_sha256,ack.payload_sha256);
      assert.equal(after.evidence.consumer_ack.accepted,false);assert.equal(after.evidence.previous_consumer_ack.accepted,true);
      assert.equal(after.evidence.revision_requires_new_ack,true);
      assert.notEqual(after.evidence.source_revision,ack.evidence.source_revision);
      const again=(await db.query('SELECT public.powerhouse_daily_source_consume_v1($1::date) AS result',[day])).rows[0].result;
      assert.equal(again.consumer_accepted,true);
      assert.equal((await brain(db,day)).evidence.consumer_ack.consumed_revision,after.evidence.source_revision);
      assert.equal((await brain(db,day)).state,'OPEN','Source receipt does not fulfill an experiment or delivery');
    });
    await t.test('newest authentic missing report stays red and unknown counts stay null',async()=>{
      const absent=receipt(34001,`${day}T14:00:00Z`,{missing:true});await writeReceipt(db,absent);await archive(db,day);
      const row=(await daily(db,day)).find(r=>r.source_key==='technical_seo_audit');
      assert.equal(row.quality,'MISSING_PASSING_TECHNICAL_AUDIT_PROOF');assert.equal(row.metrics.report_present,false);
      assert.equal(row.metrics.pages,null);assert.equal(row.metrics.issue_counts,null);assert.equal(row.metrics.browser,null);
      assert.deepEqual(row.evidence.original_receipt,absent.evidence);
      const before=await observation(db,absent.key);await writeReceipt(db,absent);assert.deepEqual(await observation(db,absent.key),before);
    });
    await t.test('untrusted latest observation is not promoted, and malformed positive coverage never becomes green',async()=>{
      const forged=receipt(35001,`${day}T15:00:00Z`);forged.evidence.provenance.native_job_verified=false;
      await db.exec(`INSERT INTO public.powerhouse_evidence_source_observations(source_key,dedupe_key,external_event_id,observed_at,evidence)
        VALUES('technical_seo_audit','${forged.key}','${forged.event}','${forged.at}','${JSON.stringify(forged.evidence).replaceAll("'","''")}');`);
      await archive(db,day);let row=(await daily(db,day)).find(r=>r.source_key==='technical_seo_audit');
      assert.equal(row.evidence.original_receipt.audit_job.run_id,'34001');
      const incomplete=receipt(35002,`${day}T15:30:00Z`);incomplete.evidence.report.browser.observed_checks=5;
      await db.exec(`INSERT INTO public.powerhouse_evidence_source_observations(source_key,dedupe_key,external_event_id,observed_at,evidence)
        VALUES('technical_seo_audit','${incomplete.key}','${incomplete.event}','${incomplete.at}','${JSON.stringify(incomplete.evidence).replaceAll("'","''")}');`);
      await archive(db,day);row=(await daily(db,day)).find(r=>r.source_key==='technical_seo_audit');
      assert.equal(row.quality,'MISSING_PASSING_TECHNICAL_AUDIT_PROOF');assert.equal(row.metrics.browser.observed_checks,5);
    });
    await t.test('Europe/Amsterdam day boundaries use native audit completion across the DST transition',async()=>{
      const date='2025-03-30';await seedDaily(db,date);
      for(const [run,at] of [[36001,'2025-03-29T22:59:59.999Z'],[36002,'2025-03-29T23:00:00Z'],[36003,'2025-03-30T21:59:59.999Z'],[36004,'2025-03-30T22:00:00Z']])await writeReceipt(db,receipt(run,at));
      const result=await archive(db,date),row=(await daily(db,date)).find(r=>r.source_key==='technical_seo_audit');
      assert.equal(result.source_count,29);assert.equal(row.evidence.original_receipt.audit_job.run_id,'36003');
      assert.equal(Date.parse(row.source_observed_at),Date.parse('2025-03-30T21:59:59.999Z'));
      const next=await archive(db,'2025-03-31');assert.equal(next.additional_source_types_archived,9);
      assert.equal((await daily(db,'2025-03-31')).find(r=>r.source_key==='technical_seo_audit').evidence.original_receipt.audit_job.run_id,'36004');
    });
    await t.test('new native attempts append facts and same source revision never manufactures downstream acceptance',async()=>{
      const first=receipt(37001,`${day}T16:00:00Z`),second=receipt(37001,`${day}T16:10:00Z`,{attempt:2,red:true});
      const id1=await writeReceipt(db,first),id2=await writeReceipt(db,second);assert.notEqual(id1,id2);
      await archive(db,day);const state=await brain(db,day);
      assert.equal(state.evidence.consumer_ack.accepted,false);assert.equal(state.state,'OPEN');
      assert.equal((await daily(db,day)).find(r=>r.source_key==='technical_seo_audit').evidence.original_receipt.provenance.run_attempt,2);
      assert.deepEqual((await definitions(db)).filter(r=>[names.consumer,names.heartbeat].includes(r.signature)),baseline.filter(r=>[names.consumer,names.heartbeat].includes(r.signature)));
    });
    await t.test('equal native completion times use numeric run and attempt order, including a newer failed attempt',async()=>{
      const at=`${day}T17:00:00Z`;
      for(const row of [receipt(9,at,{attempt:10}),receipt(10,at,{attempt:9}),receipt(10,at,{attempt:10,red:true})])await writeReceipt(db,row);
      await archive(db,day);const row=(await daily(db,day)).find(r=>r.source_key==='technical_seo_audit');
      assert.equal(row.evidence.original_receipt.provenance.run_id,'10');
      assert.equal(row.evidence.original_receipt.provenance.run_attempt,10);
      assert.equal(row.quality,'MISSING_PASSING_TECHNICAL_AUDIT_PROOF');
    });
  }finally{await db.close();}
});
