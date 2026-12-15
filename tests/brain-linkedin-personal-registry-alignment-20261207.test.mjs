import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {randomBytes,createHash} from 'node:crypto';
import {isVerifiedPersonalFounderPerspective,personalFirstPersonSourceViolations} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';

const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261207134500_linkedin_personal_registry_source_and_time_alignment.sql');
const signatures={
  trigger:'public.enforce_linkedin_personal_obligation_identity_gate_v3()',
  writer:'public.record_content_publication_state(text,date,text,text,text,text,text,text,jsonb,jsonb,text,text)',
  reconciler:'public.powerhouse_reconcile_content_outcomes_v1(date)',
  callback:'public.reconcile_social_post_publication_obligation()',
  source:'public.powerhouse_personal_founder_source_v1(date,jsonb)',
  time:'public.powerhouse_linkedin_personal_published_at_v1(date,text,jsonb)',
};
const expectedBase={
  "public.enforce_linkedin_personal_obligation_identity_gate_v3()": "9752d66fe50fe640a3689267b7dafcd7",
  "public.record_content_publication_state(text,date,text,text,text,text,text,text,jsonb,jsonb,text,text)": "1d01a25dd419ca08f68ebc2b4cbbf7e1",
  "public.powerhouse_reconcile_content_outcomes_v1(date)": "8b53c3301e9ac56699185e0d1b491e79",
  "public.reconcile_social_post_publication_obligation()": "8e06650c1dd1e70c8ff4e9f1d76bce19"
};
function originalFunction(source,name){
  const found=source.match(new RegExp(`create or replace function public\\.${name}\\b[\\s\\S]+?as (\\$[a-z_]*\\$)[\\s\\S]+?\\1\\s*;`,'i'));
  assert.ok(found,`Original function ${name} is present`);return found[0];
}
const originalTrigger=originalFunction(read('supabase/migrations/20261007113609_linkedin_personal_ai_native_builder_obligation_gate_v2.sql'),'enforce_linkedin_personal_obligation_identity_gate_v3');
const originalWriter=originalFunction(read('supabase/migrations/20261006103856_linkedin_company_live_proof_state_canonical_v3.sql'),'record_content_publication_state');
const originalReconciler=originalFunction(read('supabase/migrations/20261207074500_original_reconciliation_channel_isolation_v1.sql'),'powerhouse_reconcile_content_outcomes_v1');
const originalCallbackRepo=originalFunction(read('supabase/migrations/20261006102754_linkedin_company_org_oauth_live_proof_guard_v1.sql'),'reconcile_social_post_publication_obligation');
// Independent production catalog snapshot, read before this repair; only whitespace differs from the original migration.
const originalCallback="CREATE OR REPLACE FUNCTION public.reconcile_social_post_publication_obligation()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\ndeclare\n  v_date date;\n  v_channel text;\n  v_status text;\n  v_evidence jsonb;\n  v_ob_evidence jsonb;\n  v_company_live_proof boolean := false;\nbegin\n  if new.published_at is null then\n    return new;\n  end if;\n\n  v_date := (new.published_at at time zone 'Europe/Amsterdam')::date;\n  v_channel := case\n    when new.channel_kind in ('linkedin_personal','linkedin_company','instagram') then new.channel_kind\n    when lower(coalesce(new.platform,'')) = 'instagram' then 'instagram'\n    else null\n  end;\n  if v_channel is null then\n    return new;\n  end if;\n\n  select o.status, public.powerhouse_jsonb_object_v1(o.evidence)\n    into v_status, v_ob_evidence\n  from public.content_publication_obligations o\n  where o.tenant_id = new.tenant_id\n    and o.publication_date = v_date\n    and o.channel = v_channel;\n\n  if v_status is null then\n    return new;\n  end if;\n\n  if v_channel in ('linkedin_personal','instagram') then\n    update public.content_publication_obligations\n       set external_id = coalesce(nullif(new.external_post_id,''), external_id),\n           published_at = coalesce(published_at, new.published_at),\n           evidence = public.powerhouse_jsonb_object_v1(evidence) || jsonb_build_object(\n             'transport_only',true,\n             'identity_guard_required',true,\n             'transport_source','social_posts',\n             'transport_post_id',new.post_id,\n             'transport_external_post_id',new.external_post_id,\n             'transport_observed_at',now()\n           ),\n           updated_at = now()\n     where tenant_id = new.tenant_id\n       and publication_date = v_date\n       and channel = v_channel;\n    return new;\n  end if;\n\n  if v_channel='linkedin_company' then\n    v_company_live_proof :=\n      public.powerhouse_jsonb_true(v_ob_evidence,'provider_truth_verified')\n      and public.powerhouse_jsonb_true(v_ob_evidence,'linkedin_company_admin_oauth_proven')\n      and public.powerhouse_jsonb_true(v_ob_evidence,'organization_write_scope_verified')\n      and public.powerhouse_jsonb_true(v_ob_evidence,'company_oauth_fresh_verified')\n      and nullif(v_ob_evidence->>'company_oauth_connection_id','') is not null\n      and nullif(v_ob_evidence->>'company_oauth_verified_at','') is not null\n      and coalesce(v_ob_evidence->>'author_urn',v_ob_evidence->>'organization_urn','')='urn:li:organization:18234216';\n\n    if not v_company_live_proof then\n      update public.content_publication_obligations\n         set external_id = coalesce(nullif(new.external_post_id,''), external_id),\n             published_at = coalesce(published_at, new.published_at),\n             evidence = public.powerhouse_jsonb_object_v1(evidence) || jsonb_build_object(\n               'transport_only',true,\n               'transport_source','social_posts',\n               'transport_post_id',new.post_id,\n               'transport_external_post_id',new.external_post_id,\n               'transport_observed_at',now(),\n               'linkedin_company_live_proof_guard','BLOCKED_PENDING_ORG_OAUTH_AND_EXACT_READBACK'\n             ),\n             updated_at = now()\n       where tenant_id = new.tenant_id\n         and publication_date = v_date\n         and channel = v_channel;\n      return new;\n    end if;\n  end if;\n\n  if public.content_publication_state_rank(v_status) >= public.content_publication_state_rank('LIVE_PROVEN') then\n    update public.content_publication_obligations\n       set external_id = coalesce(nullif(new.external_post_id,''), external_id),\n           published_at = coalesce(published_at, new.published_at),\n           updated_at = now()\n     where tenant_id = new.tenant_id\n       and publication_date = v_date\n       and channel = v_channel;\n    return new;\n  end if;\n\n  v_evidence := jsonb_build_object(\n    'source','social_posts',\n    'post_id',new.post_id,\n    'external_post_id',new.external_post_id,\n    'channel_id',new.channel_id,\n    'channel_name',new.channel_name,\n    'channel_kind',v_channel,\n    'published_at',new.published_at,\n    'linkedin_company_live_proof_guard','PASSED'\n  );\n\n  perform public.record_content_publication_state(\n    new.tenant_id,\n    v_date,\n    v_channel,\n    'LIVE_PROVEN',\n    new.post_id,\n    null,\n    coalesce(new.external_post_id,new.post_id),\n    null,\n    v_evidence,\n    '{}'::jsonb,\n    'Meet prestaties en schrijf outcome/learning terug.',\n    null\n  );\n\n  update public.content_publication_obligations\n     set published_at = coalesce(published_at, new.published_at),\n         updated_at = now()\n   where tenant_id = new.tenant_id\n     and publication_date = v_date\n     and channel = v_channel;\n\n  return new;\nend;\n$function$;\n";
// Exact read-only catalog definitions of the four unchanged original dependencies.
// They execute in the isolated database, including the original sync function; no route stub is used.
const dependencySQL="CREATE OR REPLACE FUNCTION public.content_publication_state_rank(p_status text)\n RETURNS integer\n LANGUAGE sql\n IMMUTABLE\n SET search_path TO 'public', 'pg_catalog'\nAS $function$\n  select case p_status\n    when 'PLANNED' then 10\n    when 'GENERATED' then 20\n    when 'APPROVED' then 30\n    when 'DISPATCHED' then 40\n    when 'PUBLISHED' then 50\n    when 'LIVE_PROVEN' then 60\n    when 'MEASURED' then 70\n    when 'LEARNED' then 80\n    when 'SKIPPED' then 90\n    when 'BLOCKED' then 5\n    when 'FAILED' then 5\n    else -1\n  end;\n$function$;\nCREATE OR REPLACE FUNCTION public.powerhouse_jsonb_object_v1(p_value jsonb)\n RETURNS jsonb\n LANGUAGE plpgsql\n IMMUTABLE\n SET search_path TO 'public', 'pg_catalog'\nAS $function$\ndeclare\n  v_type text;\n  v_parsed jsonb;\n  v_item jsonb;\n  v_result jsonb := '{}'::jsonb;\n  v_non_numeric boolean := false;\nbegin\n  if p_value is null then return '{}'::jsonb; end if;\n  v_type := jsonb_typeof(p_value);\n\n  if v_type='object' then\n    select exists(\n      select 1 from jsonb_object_keys(p_value) k where k !~ '^[0-9]+$'\n    ) into v_non_numeric;\n    if v_non_numeric or p_value='{}'::jsonb then return p_value; end if;\n    return '{}'::jsonb;\n  end if;\n\n  if v_type='string' then\n    begin\n      v_parsed := (p_value #>> '{}')::jsonb;\n    exception when others then\n      return '{}'::jsonb;\n    end;\n    return public.powerhouse_jsonb_object_v1(v_parsed);\n  end if;\n\n  if v_type='array' then\n    for v_item in select value from jsonb_array_elements(p_value)\n    loop\n      v_result := v_result || public.powerhouse_jsonb_object_v1(v_item);\n    end loop;\n    return v_result;\n  end if;\n\n  return '{}'::jsonb;\nend;\n$function$;\nCREATE OR REPLACE FUNCTION public.powerhouse_jsonb_true(p_value jsonb, p_key text)\n RETURNS boolean\n LANGUAGE sql\n IMMUTABLE PARALLEL SAFE\n SET search_path TO 'public', 'pg_temp'\nAS $function$\n  select lower(coalesce(p_value ->> p_key, 'false')) = 'true'\n$function$;\nCREATE OR REPLACE FUNCTION public.sync_content_publication_obligations(p_from date DEFAULT (timezone('Europe/Amsterdam'::text, now()))::date, p_to date DEFAULT (timezone('Europe/Amsterdam'::text, now()))::date)\n RETURNS integer\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\ndeclare v_count integer := 0;\nbegin\n if p_from is null or p_to is null or p_to<p_from then raise exception 'INVALID_PUBLICATION_RANGE'; end if;\n insert into public.content_publication_obligations(\n tenant_id,publication_date,channel,experiment_id,content_kind,status,next_action,updated_at\n )\n select 'canonical', e.calendar_date,ch.channel,e.experiment_id,\n   case when ch.channel='blog' then 'blog' else 'social' end,'PLANNED',\n   case when ch.channel='blog' then\n     'Selecteer exact \u00e9\u00e9n goedgekeurde due slug en lever via candidate PR \u2192 BG169 \u2192 live proof.'\n   else 'Genereer/publiceer via de bestaande kanaallane en koppel live bewijs plus metrics terug.'\n   end,now()\n from public.social_experiments e\n cross join lateral (select distinct value as channel\n   from jsonb_array_elements_text(coalesce(e.target_channels,'[]'::jsonb)) as c(value)) ch\n where e.calendar_date between p_from and p_to and e.tenant_id='canonical'\n   and ch.channel in ('linkedin_personal','linkedin_company','instagram','blog')\n on conflict (tenant_id,publication_date,channel) do update\n set experiment_id=excluded.experiment_id,\n     content_kind=excluded.content_kind,\n     updated_at=now()\n where (content_publication_obligations.experiment_id,\n        content_publication_obligations.content_kind)\n   is distinct from\n       (excluded.experiment_id,excluded.content_kind);\n get diagnostics v_count=row_count;\n return v_count;\nend;$function$;\n";
const fixtureSchema="DO $roles$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role; END IF; END $roles$;\nCREATE TABLE public.bg_gezondheid(\n  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,\n  gemeten_op timestamp with time zone DEFAULT now() NOT NULL,\n  onderdeel text NOT NULL,\n  soort text NOT NULL,\n  status text NOT NULL,\n  detail text,\n  gegevens jsonb DEFAULT '{}'::jsonb NOT NULL\n);\nCREATE TABLE public.brain_records(\n  tenant_id text NOT NULL,\n  record_id text NOT NULL,\n  record_type text NOT NULL,\n  record_kind text NOT NULL,\n  subject_id text NOT NULL,\n  correlation_id text,\n  predecessor_ids text[] DEFAULT '{}'::text[] NOT NULL,\n  owner_id text,\n  status text DEFAULT 'OBSERVED'::text NOT NULL,\n  observed_at timestamp with time zone NOT NULL,\n  executed boolean DEFAULT false NOT NULL,\n  verified boolean DEFAULT false NOT NULL,\n  result jsonb,\n  evidence_ids text[] DEFAULT '{}'::text[] NOT NULL,\n  provenance jsonb DEFAULT '{}'::jsonb NOT NULL,\n  payload jsonb DEFAULT '{}'::jsonb NOT NULL,\n  idempotency_key text NOT NULL,\n  source_revision text,\n  stored_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL\n);\nCREATE TABLE public.content_publication_obligations(\n  tenant_id text NOT NULL,\n  publication_date date NOT NULL,\n  channel text NOT NULL,\n  experiment_id text NOT NULL,\n  content_kind text NOT NULL,\n  status text DEFAULT 'PLANNED'::text NOT NULL,\n  content_id text,\n  slug text,\n  external_id text,\n  canonical_url text,\n  generated_at timestamp with time zone,\n  approved_at timestamp with time zone,\n  dispatched_at timestamp with time zone,\n  published_at timestamp with time zone,\n  live_proven_at timestamp with time zone,\n  measured_at timestamp with time zone,\n  learned_at timestamp with time zone,\n  last_error text,\n  recovery_attempts integer DEFAULT 0 NOT NULL,\n  evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  metrics jsonb DEFAULT '{}'::jsonb NOT NULL,\n  next_action text,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL\n);\nCREATE TABLE public.powerhouse_channel_decisions(\n  run_date date NOT NULL,\n  channel text NOT NULL,\n  decision text NOT NULL,\n  state text DEFAULT 'decided'::text NOT NULL,\n  priority numeric,\n  confidence numeric,\n  topic_key text,\n  content_key text,\n  rationale text NOT NULL,\n  scheduled_for timestamp with time zone,\n  delivery_ref text,\n  delivery_evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  learning_evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  source_recommendation_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL\n);\nCREATE TABLE public.powerhouse_content_artifacts(\n  run_date date NOT NULL,\n  channel text NOT NULL,\n  artifact_type text NOT NULL,\n  title text,\n  body text NOT NULL,\n  cta text,\n  content_brief text,\n  generation_evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  status text DEFAULT 'content_ready'::text NOT NULL,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL\n);\nCREATE TABLE public.powerhouse_content_recommendations(\n  recommendation_id uuid DEFAULT gen_random_uuid() NOT NULL,\n  dedupe_key text NOT NULL,\n  run_date date NOT NULL,\n  topic_key text NOT NULL,\n  content_key text,\n  target_channel text,\n  recommendation_type text NOT NULL,\n  priority numeric DEFAULT 0 NOT NULL,\n  reason text DEFAULT ''::text NOT NULL,\n  evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  status text DEFAULT 'suggested'::text NOT NULL,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL\n);\nCREATE TABLE public.social_experiments(\n  tenant_id text NOT NULL,\n  experiment_id text NOT NULL,\n  hypothesis text NOT NULL,\n  primary_metric text NOT NULL,\n  comparison_scope jsonb DEFAULT '{}'::jsonb NOT NULL,\n  started_at timestamp with time zone NOT NULL,\n  ended_at timestamp with time zone,\n  status text NOT NULL,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL,\n  recipe jsonb DEFAULT '{}'::jsonb NOT NULL,\n  source_signals jsonb DEFAULT '[]'::jsonb NOT NULL,\n  commercial_hypothesis text,\n  target_channels jsonb DEFAULT '[]'::jsonb NOT NULL,\n  calendar_date date,\n  onderdeel text,\n  pagina text,\n  controle text,\n  variant text,\n  meetpunt text,\n  min_steekproef integer DEFAULT 50,\n  looptijd_dagen integer DEFAULT 21,\n  beslisdatum date,\n  basislijn jsonb,\n  resultaat jsonb,\n  advies text,\n  besluit text,\n  besloten_op timestamp with time zone,\n  learning_id text,\n  voorgesteld_door text,\n  onderbouwing text\n);\nCREATE TABLE public.social_posts(\n  tenant_id text NOT NULL,\n  post_id text NOT NULL,\n  platform text NOT NULL,\n  external_post_id text NOT NULL,\n  published_at timestamp with time zone,\n  content_hash text,\n  topic text,\n  content_pillar text,\n  audience text,\n  funnel_stage text,\n  format text,\n  hook_type text,\n  narrative_type text,\n  emotion text,\n  cta_type text,\n  source_campaign_id text,\n  learning_status text,\n  learning_id text,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL,\n  channel_id text,\n  channel_name text,\n  channel_kind text,\n  winner_recommendation_id uuid,\n  winner_score_version text\n);\nCREATE UNIQUE INDEX bg_gezondheid_pkey ON public.bg_gezondheid USING btree (id);\nCREATE UNIQUE INDEX brain_records_pkey ON public.brain_records USING btree (tenant_id, record_id);\nCREATE UNIQUE INDEX brain_records_tenant_idempotency_uq ON public.brain_records USING btree (tenant_id, idempotency_key);\nCREATE UNIQUE INDEX content_publication_obligations_pkey ON public.content_publication_obligations USING btree (tenant_id, publication_date, channel);\nCREATE UNIQUE INDEX powerhouse_channel_decisions_pkey ON public.powerhouse_channel_decisions USING btree (run_date, channel);\nCREATE UNIQUE INDEX powerhouse_content_artifacts_pkey ON public.powerhouse_content_artifacts USING btree (run_date, channel);\nCREATE UNIQUE INDEX powerhouse_content_recommendations_dedupe_key_key ON public.powerhouse_content_recommendations USING btree (dedupe_key);\nCREATE UNIQUE INDEX powerhouse_content_recommendations_pkey ON public.powerhouse_content_recommendations USING btree (recommendation_id);\nCREATE UNIQUE INDEX social_experiments_pkey ON public.social_experiments USING btree (tenant_id, experiment_id);\n";

test('one original founder-registry repair preserves other routes and restricted authority',()=>{
  assert.deepEqual([...migration.matchAll(/CREATE OR REPLACE FUNCTION public\.(\w+)/gi)].map(m=>m[1]),[
    'powerhouse_personal_founder_source_v1','powerhouse_linkedin_personal_published_at_v1',
    'enforce_linkedin_personal_obligation_identity_gate_v3','record_content_publication_state','powerhouse_reconcile_content_outcomes_v1','reconcile_social_post_publication_obligation']);
  assert.doesNotMatch(migration,/\b(?:CREATE TABLE|CREATE TRIGGER|DROP TRIGGER|DISABLE TRIGGER|ALTER TABLE|ALTER ROLE|CREATE POLICY|cron\.)\b/i);
  assert.doesNotMatch(migration,/CREATE OR REPLACE FUNCTION public\.(?:enforce_linkedin_personal_artifact_identity_gate_v3|powerhouse_issue_social_publish_capability_v1|powerhouse_consume_social_publish_capability_v1)\b/i);
  const body=s=>s.match(/\bas\s+(\$[a-z_]*\$)([\s\S]*?)\1\s*;/i)[2];
  const writer=body(originalFunction(migration,'record_content_publication_state'));
  const oldWriterBody=body(originalWriter);
  assert.equal(writer.slice(0,writer.indexOf('      published_at=')),oldWriterBody.slice(0,oldWriterBody.indexOf('      published_at=')),'All state, tenant, company OAuth, evidence and metric behavior before timestamp is retained');
  assert.equal(writer.slice(writer.indexOf('      live_proven_at=')),oldWriterBody.slice(oldWriterBody.indexOf('      live_proven_at=')),'Other original timestamp/state behavior remains');
  const changed=body(originalFunction(migration,'powerhouse_reconcile_content_outcomes_v1'));
  const oldReconcilerBody=body(originalReconciler);
  assert.equal(changed.slice(0,changed.indexOf('             published_at =')),oldReconcilerBody.slice(0,oldReconcilerBody.indexOf('             published_at =')));
  assert.equal(changed.slice(changed.indexOf('             updated_at = now()')),oldReconcilerBody.slice(oldReconcilerBody.indexOf('             updated_at = now()')),'Isolation boundaries and every later original reconciliation branch remain byte-identical');
  const callback=body(originalFunction(migration,'reconcile_social_post_publication_obligation'));
  const oldCallbackBody=body(originalCallback);
  const sqlTokens=sql=>sql.match(/'(?:''|[^'])*'|"(?:""|[^"])*"|[A-Za-z_][A-Za-z0-9_]*|[0-9]+|[^\s]/g);
  assert.deepEqual(sqlTokens(oldCallbackBody),sqlTokens(body(originalCallbackRepo)),'The two reviewed baseline definitions preserve every SQL token and quoted literal');
  assert.equal(callback.slice(0,callback.indexOf('           published_at =')),oldCallbackBody.slice(0,oldCallbackBody.indexOf('           published_at =')),'Original callback selection, NULL-time no-op and current status lookup remain');
  assert.equal(callback.slice(callback.indexOf('           evidence =')),oldCallbackBody.slice(oldCallbackBody.indexOf('           evidence =')),'Original callback evidence and all later channel branches remain byte-identical');
  for(const name of ['source','time','writer','reconciler','callback']){
    assert.ok(migration.includes(`REVOKE ALL ON FUNCTION ${signatures[name]} FROM PUBLIC, anon, authenticated;`));
    assert.ok(migration.includes(`GRANT EXECUTE ON FUNCTION ${signatures[name]} TO service_role;`));
  }
});

const modulePath=process.env.PERSONAL_REGISTRY_TEST_PGLITE_MODULE;
const cryptoModulePath=process.env.PERSONAL_REGISTRY_TEST_PGCRYPTO_MODULE;
const databaseUrl=process.env.PERSONAL_REGISTRY_TEST_DATABASE_URL;
const requirePostgres=process.env.PERSONAL_REGISTRY_REQUIRE_POSTGRES==='1'
  || ['HISTORICAL_REPLAY','SHADOW','CANARY'].includes(process.env.POWERHOUSE_LEARNING_EVAL_MODE);
const pgConfigured=Boolean(modulePath||databaseUrl);

async function openDatabase(){
  if(modulePath){
    assert.ok(cryptoModulePath,'Use the real PGlite pgcrypto extension; hash/random stubs are forbidden');
    const {PGlite}=await import(pathToFileURL(modulePath).href);
    const {pgcrypto}=await import(pathToFileURL(cryptoModulePath).href);
    return await PGlite.create({extensions:{pgcrypto}});
  }
  const service=new URL(databaseUrl);
  assert.ok(['postgres:','postgresql:'].includes(service.protocol));
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(service.hostname),'Replay may use only the existing local CI service');
  const dbName=`personal_registry_${randomBytes(8).toString('hex')}`;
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
        const wrapped=/^(?:INSERT|UPDATE|DELETE)\b/i.test(statement)
          ?`WITH document_query AS (${statement}) SELECT coalesce(json_agg(document_query),'[]'::json) FROM document_query;`
          :`SELECT coalesce(json_agg(document_query),'[]'::json) FROM (${statement}) document_query;`;
        const {stdout}=await promisify(execFile)('psql',[...command(isolated.href),'--command',wrapped],{encoding:'utf8',maxBuffer:4*1024*1024});
        return {rows:JSON.parse(stdout.trim()||'[]')};
      }catch(error){throw new Error(String(error.stderr||'Local PostgreSQL query failed'));}
    },
    async close(){run(service.href,`DROP DATABASE ${dbName};`);}
  };
}



const clone=value=>JSON.parse(JSON.stringify(value));
const hash=value=>createHash('sha256').update(value).digest('hex');
const canonicalAuthor='urn:li:person:SyntheticAuthor';
function fixture(mode='founder',day='2026-12-01'){
  const e={personal_founder_perspective_verified:true,personal_founder_perspective_policy:'personal-linkedin-trusted-advisor-perspective-v1',
    founder_view_event_verified:true,founder_view_event_kind:'direct_user_stated_design_preference',source_kind:'verified_personal_source',
    personal_truth_verified:true,first_person_claims_verified:true,first_person_claims_present:true,arthur_anchor_verified:true,source_backed:true,
    business_topic:true,personal_life_topic:false,corporate_voice:false,company_page_interchangeable:false,forced_business_moral:false,
    ai_native_builder_story_verified:false,observational_personal_theme_verified:false,public_theme_source_verified:false,
    identity_contract:'arthur-personal-linkedin-identity-v4',identity_gate_version:'channel-identity-hard-gate-v3',
    content_id:'synthetic-direct-user-perspective',source_text:'Ik vind dat ik mijn eigen ontwerpkeuze duidelijk moet kunnen uitleggen. Dat is mijn voorkeur en geen bewering over een klantresultaat.',
    source_lineage:['current-chat:user-fact:2026-12-01:synthetic-isolated-fixture'],research_claims_present:false,sensitive_private_detail:false};
  if(mode!=='founder'){
    delete e.personal_founder_perspective_verified;delete e.personal_founder_perspective_policy;delete e.founder_view_event_verified;delete e.founder_view_event_kind;
    e.personal_life_topic=true;e.business_topic=false;e.personal_life_only_policy='personal-linkedin-personal-life-only-v1';
    if(mode==='observational'){e.observational_personal_theme_verified=true;e.public_theme_source_verified=true;e.first_person_claims_present=false;e.personal_truth_verified=false;}
    if(mode==='builder'){e.ai_native_builder_story_verified=true;e.ai_native_builder_policy='personal-linkedin-ai-native-builder-v1';e.build_event_verified=true;e.business_topic=true;e.personal_life_topic=false;}
  }
  const f={day,sourceId:'11111111-2222-4333-8444-555555555555',source:e,
    body:'Ik koos voor een eenvoudiger ontwerp, omdat ik mijn eigen afweging wil kunnen uitleggen. Ik vond de zichtbare keuze belangrijker dan een lange lijst opties. Welke afweging zou jij zelf maken?',
    ref:'urn:li:share:7531272957273227264',author:canonicalAuthor,experiment:'synthetic-personal-registry-replay'};
  f.generation={recommendation_id:f.sourceId,personal_source_recommendation_id:f.sourceId,identity_gate_evidence:clone(e),final_copy_approved:true};
  f.evidence={provider:'composio',provider_post_id:f.ref,author_urn:f.author,provider_create_success:true,provider_publication_ack_verified:true,
    provider_truth_verified:false,provider_status:'published',republish_forbidden:true,personal_source_recommendation_id:f.sourceId,
    pre_publish_gate:'passed',final_text_hash:hash(f.body),identity_gate_evidence:clone(e)};
  return f;
}
function nativeEvidence(f,instant=`${f.day}T08:30:00.000Z`){
  return {...clone(f.evidence),provider_post_id:f.ref,author_urn:f.author,provider_truth_verified:true,published_at:instant,
    linkedin_readback:{id:f.ref,author:f.author,commentary:f.body,lifecycleState:'PUBLISHED',publishedAt:Date.parse(instant)}};
}
function publicEvidence(f,instant=`${f.day}T08:30:00.000Z`){
  return {...clone(f.evidence),provider_truth_verified:true,provider_truth_source:'independent_public_linkedin_page',
    public_provider_readback_contract:'linkedin-original-public-page-readback-v1',independent_public_source:'SCRAPECREATORS_GET_LINKEDIN_POST',
    public_linkedin_urn:f.ref,independent_public_readback_verified:true,independent_public_full_copy_matched:true,
    readback_exact_first_85_characters_matched:true,readback_exact_last_90_characters_matched:true,
    independent_public_author_url:'https://linkedin.com/in/arthurprinsen/',
    independent_public_post_url:'https://linkedin.com/posts/arthurprinsen_synthetic-activity-7531272957273227264-Abcd/',
    independent_public_published_at:instant,independent_public_readback_checked_at:'2026-12-07T13:00:00.000Z'};
}
async function scalar(db,sql,args=[]){return (await db.query(sql,args)).rows[0].value;}
async function reset(db,f,{obligation=true}={}){
  await db.exec('TRUNCATE public.brain_records,public.powerhouse_channel_decisions,public.powerhouse_content_artifacts,public.powerhouse_content_recommendations,public.content_publication_obligations,public.social_experiments,public.social_posts,public.bg_gezondheid;');
  await db.query(`INSERT INTO public.brain_records(tenant_id,record_id,record_type,record_kind,subject_id,observed_at,idempotency_key,result)
    VALUES('canonical','linkedin-composio-setup-current-state-v1','fixture','fixture','fixture',now(),'synthetic-setup',$1::jsonb) RETURNING record_id`,[JSON.stringify({personal_author_urn:f.author})]);
  await db.query(`INSERT INTO public.social_experiments(tenant_id,experiment_id,hypothesis,primary_metric,started_at,status,target_channels,calendar_date)
    VALUES('canonical',$1,'Synthetic SQL fixture','not_measured',now(),'active','["linkedin_personal"]',$2::date) RETURNING experiment_id`,[f.experiment,f.day]);
  await db.query(`INSERT INTO public.powerhouse_content_recommendations(recommendation_id,dedupe_key,run_date,topic_key,target_channel,recommendation_type,evidence)
    VALUES($1::uuid,'synthetic-source',$2::date,'synthetic-direct-user-perspective','linkedin_personal','personal_source',$3::jsonb) RETURNING recommendation_id`,[f.sourceId,f.day,JSON.stringify(f.source)]);
  await db.query(`INSERT INTO public.powerhouse_content_artifacts(run_date,channel,artifact_type,body,generation_evidence,status)
    VALUES($1::date,'linkedin_personal','linkedin_post',$2,$3::jsonb,'published') RETURNING run_date`,[f.day,f.body,JSON.stringify(f.generation)]);
  await db.query(`INSERT INTO public.powerhouse_channel_decisions(run_date,channel,decision,state,rationale,delivery_ref,delivery_evidence)
    VALUES($1::date,'linkedin_personal','publish','published','Synthetic original provider ACK',$2,$3::jsonb) RETURNING run_date`,[f.day,f.ref,JSON.stringify(f.evidence)]);
  if(obligation)await db.query(`INSERT INTO public.content_publication_obligations(tenant_id,publication_date,channel,experiment_id,content_kind,status,metrics)
    VALUES('canonical',$1::date,'linkedin_personal',$2,'social','APPROVED','{"views":null,"likes":null,"comments":null}') RETURNING publication_date`,[f.day,f.experiment]);
}
async function updateSource(db,f){
  await db.query('UPDATE public.powerhouse_content_recommendations SET evidence=$1::jsonb WHERE recommendation_id=$2::uuid RETURNING recommendation_id',[JSON.stringify(f.source),f.sourceId]);
  await db.query('UPDATE public.powerhouse_content_artifacts SET generation_evidence=$1::jsonb,body=$3 WHERE run_date=$2::date RETURNING run_date',[JSON.stringify(f.generation),f.day,f.body]);
}
const sourceAllowed=(db,f,e=f.source)=>scalar(db,'SELECT public.powerhouse_personal_founder_source_v1($1::date,$2::jsonb) AS value',[f.day,JSON.stringify(e)]);
const provenTime=(db,f,e=f.evidence)=>scalar(db,'SELECT public.powerhouse_linkedin_personal_published_at_v1($1::date,$2,$3::jsonb) AS value',[f.day,f.ref,JSON.stringify(e)]);
const record=(db,f,e=f.evidence,status='PUBLISHED',tenant='canonical')=>scalar(db,`SELECT to_jsonb(public.record_content_publication_state($1,$2::date,'linkedin_personal',$3,NULL,NULL,$4,NULL,$5::jsonb,'{}'::jsonb,'Keep the existing provider side effect; never republish',NULL)) AS value`,[tenant,f.day,status,f.ref,JSON.stringify(e)]);
const reconcile=(db,f)=>scalar(db,'SELECT public.powerhouse_reconcile_content_outcomes_v1($1::date) AS value',[f.day]);
const obligation=db=>scalar(db,"SELECT to_jsonb(o) AS value FROM public.content_publication_obligations o WHERE tenant_id='canonical' AND channel='linkedin_personal'");
const expectInstant=(actual,expected,message)=>{assert.notEqual(actual,null,message||'An actual timestamp is required');assert.equal(new Date(actual).getTime(),Date.parse(expected),message);};
const importSocial=(db,f,time,channel='linkedin_personal')=>db.query(`INSERT INTO public.social_posts(tenant_id,post_id,platform,channel_kind,external_post_id,published_at)
  VALUES('canonical','synthetic-social-import','linkedin',$1,$2,$3::timestamptz) RETURNING post_id`,[channel,f.ref,time]);

test('real PostgreSQL replays the original founder obligation and timestamp paths',{skip:!pgConfigured&&!requirePostgres},async t=>{
  assert.ok(pgConfigured,'A genuine PostgreSQL/PGlite runtime is mandatory for this replay');
  const db=await openDatabase();
  try{
    await db.exec(fixtureSchema);await db.exec(dependencySQL);
    await db.exec(`${originalTrigger}\n${originalWriter}\n${originalReconciler}\n${originalCallback}`);
    for(const name of ['writer','reconciler','callback'])await db.exec(`REVOKE ALL ON FUNCTION ${signatures[name]} FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION ${signatures[name]} TO service_role;`);
    await db.exec('CREATE TRIGGER trg_linkedin_personal_obligation_identity_gate_v3 BEFORE INSERT OR UPDATE ON public.content_publication_obligations FOR EACH ROW EXECUTE FUNCTION public.enforce_linkedin_personal_obligation_identity_gate_v3();');
    await db.exec('CREATE TRIGGER social_posts_publication_obligation AFTER INSERT OR UPDATE ON public.social_posts FOR EACH ROW EXECUTE FUNCTION public.reconcile_social_post_publication_obligation();');
    for(const [signature,expected] of Object.entries(expectedBase))assert.equal(await scalar(db,'SELECT md5(pg_get_functiondef($1::regprocedure)) AS value',[signature]),expected,`Immutable repository definition matches the live reviewed baseline: ${signature}`);
    await t.test('the unchanged source contract passes while the original SQL rejects its ACK',async()=>{
      const f=fixture();assert.equal(isVerifiedPersonalFounderPerspective(f.source),true);assert.deepEqual(personalFirstPersonSourceViolations(f.source,f.day),[]);
      await reset(db,f);await assert.rejects(record(db,f),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/);
      await reset(db,f,{obligation:false});const receipt=await reconcile(db,f);assert.equal(receipt.isolated_channel_boundary_count,1);
      const row=await obligation(db);assert.equal(row.status,'PLANNED');assert.equal(row.external_id,null);assert.equal(row.published_at,null);
      const boundary=await scalar(db,"SELECT gegevens AS value FROM public.bg_gezondheid WHERE onderdeel='powerhouse-content-closed-loop-tick'");
      assert.equal(boundary.provider_id,f.ref);assert.equal(boundary.republish_forbidden,true);
    });
    await t.test('the original writer incorrectly invents a time for an untimed legacy ACK',async()=>{
      const f=fixture('life');await reset(db,f);const row=await record(db,f);assert.ok(row.published_at,'Baseline now() fallback is reproduced with no timestamp in provider evidence');
    });
    await t.test('the original social callback trusts an unbound imported time',async()=>{
      const f=fixture('life');await reset(db,f);await importSocial(db,f,'2026-12-01T11:00:00Z');
      expectInstant((await obligation(db)).published_at,'2026-12-01T11:00:00Z');
    });
    await db.exec(migration);
    await t.test('the same founder source records only the known side effect through both original functions',async()=>{
      const f=fixture();await reset(db,f);const initial=clone(f.generation),row=await record(db,f);
      assert.equal(row.status,'PUBLISHED');assert.equal(row.external_id,f.ref);assert.equal(row.published_at,null);
      assert.equal(row.evidence.provider_truth_verified,false);assert.equal(row.evidence.republish_forbidden,true);
      assert.deepEqual(row.metrics,{views:null,likes:null,comments:null});assert.equal(row.live_proven_at,null);
      assert.deepEqual(await scalar(db,'SELECT generation_evidence AS value FROM public.powerhouse_content_artifacts'),initial,'Source and copy approvals were not changed by accounting');
      await assert.rejects(record(db,f,f.evidence,'LIVE_PROVEN'),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/);
      await reset(db,f,{obligation:false});const result=await reconcile(db,f);assert.equal(result.isolated_channel_boundary_count,0);
      const reconciled=await obligation(db);assert.equal(reconciled.status,'PUBLISHED');assert.equal(reconciled.external_id,f.ref);assert.equal(reconciled.published_at,null);assert.equal(reconciled.evidence.republish_forbidden,true);
      assert.equal((await reconcile(db,f)).isolated_channel_boundary_count,0);assert.equal((await obligation(db)).published_at,null);
    });
    await t.test('source, provenance, research, privacy and date denials remain effective',async()=>{
      const cases=[
        ['missing owner fact',e=>e.source_lineage=['https://example.test/article']],
        ['generated artifact source',e=>e.source_lineage.push('powerhouse_content_artifacts:generated')],
        ['Mira source',e=>e.source_lineage.push('powerhouse_mira_problem_signals_v1:generated')],
        ['public news source',e=>e.source_lineage.push('bg_externe_signalen:article')],
        ['redirect article source',e=>e.source_lineage.push('https://google.com/goto/article')],
        ['excluded old family',e=>e.content_id='legacy-approved:2026-09-13:printer-vs-haast'],
        ['private without consent',e=>e.sensitive_private_detail=true],
        ['unverified research',e=>{e.research_claims_present=true;e.research_source_evidence=[];}],
        ['invalid research timestamp',e=>{e.research_claims_present=true;e.research_source_evidence=[{verified:true,url:'https://example.test/source',checked_at:'tomorrow'}];}],
        ['non-HTTPS research',e=>{e.research_claims_present=true;e.research_source_evidence=[{verified:true,url:'http://example.test/source',checked_at:'2026-12-01T00:00:00Z'}];}],
        ['source too short',e=>e.source_text='Short'],['missing content identity',e=>e.content_id=''],
        ['wrong policy',e=>e.personal_founder_perspective_policy='other'],['wrong event kind',e=>e.founder_view_event_kind='model_inferred_experience'],
        ['builder relabel',e=>e.ai_native_builder_story_verified=true],['public theme relabel',e=>e.public_theme_source_verified=true],
        ['observational relabel',e=>e.observational_personal_theme_verified=true],
      ];
      for(const field of ['personal_founder_perspective_verified','founder_view_event_verified','personal_truth_verified','first_person_claims_verified','first_person_claims_present','arthur_anchor_verified','source_backed','business_topic'])cases.push([field,e=>e[field]=false]);
      for(const field of ['corporate_voice','company_page_interchangeable','forced_business_moral','personal_life_topic'])cases.push([field,e=>e[field]=true]);
      for(const [name,mutate] of cases){const f=fixture();mutate(f.source);assert.equal(isVerifiedPersonalFounderPerspective(f.source)&&personalFirstPersonSourceViolations(f.source,f.day).length===0,false,name);assert.equal(await sourceAllowed(db,f),false,name);}
      for(const field of ['personal_truth_verified','first_person_claims_verified','source_backed']){const f=fixture();f.source[field]='true';assert.equal(await sourceAllowed(db,f),false,'String flags cannot substitute for verified booleans');}
      const sunday=fixture('founder','2026-12-06');assert.ok(personalFirstPersonSourceViolations(sunday.source,sunday.day).includes('PERSONAL_SUNDAY_OR_INVALID_DATE'));assert.equal(await sourceAllowed(db,sunday),false);
      const researched=fixture();researched.source.research_claims_present=true;researched.source.research_source_evidence=[{verified:true,url:'https://example.test/actual-synthetic-source',checked_at:'2026-11-30T10:00:00.000Z'}];assert.equal(await sourceAllowed(db,researched),true);assert.deepEqual(personalFirstPersonSourceViolations(researched.source,researched.day),[]);
    });
    await t.test('current recommendation and exact source revision cannot be replaced by legacy flags',async()=>{
      for(const mutation of [
        "UPDATE public.powerhouse_content_recommendations SET status='rejected'",
        "UPDATE public.powerhouse_content_recommendations SET run_date='2026-11-30'",
        "UPDATE public.powerhouse_content_recommendations SET target_channel='linkedin_company'",
        "UPDATE public.powerhouse_content_recommendations SET evidence=jsonb_set(evidence,'{source_text}','\"A different user fact with a sufficient number of characters is still not the current approved source revision.\"')",
        "UPDATE public.powerhouse_content_recommendations SET evidence=jsonb_set(evidence,'{content_id}','\"different-content\"')",
        "UPDATE public.powerhouse_content_recommendations SET evidence=jsonb_set(evidence,'{source_lineage}','[\"current-chat:user-fact:different\"]')",
        "DELETE FROM public.powerhouse_content_recommendations",
      ]){const f=fixture();await reset(db,f);await db.exec(mutation);await assert.rejects(record(db,f),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/);assert.equal((await obligation(db)).external_id,null);}
      const f=fixture();f.generation.identity_gate_evidence.personal_life_topic=true;f.generation.identity_gate_evidence.business_topic=false;
      delete f.generation.identity_gate_evidence.personal_founder_perspective_verified;delete f.generation.identity_gate_evidence.personal_founder_perspective_policy;
      await reset(db,f);await assert.rejects(record(db,f),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/,'The current founder recommendation forces its original source path');
      await reset(db,fixture());await assert.rejects(record(db,fixture(),fixture().evidence,'PUBLISHED','another-tenant'),/PUBLICATION_OBLIGATION_NOT_FOUND/);
    });
    await t.test('legacy personal-life, observational and verified builder modes retain their prior source decisions',async()=>{
      for(const mode of ['life','observational','builder']){const f=fixture(mode);await reset(db,f);const row=await record(db,f);assert.equal(row.status,'PUBLISHED',mode);assert.equal(row.published_at,null,'Unknown personal time is no longer manufactured');}
      const f=fixture('builder');f.generation.identity_gate_evidence.build_event_verified=false;await reset(db,f);await assert.rejects(record(db,f),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/);
    });
    await t.test('exact native provider time is retained with canonical author, post, copy and Amsterdam day',async()=>{
      const f=fixture();await reset(db,f);const e=nativeEvidence(f);expectInstant(await provenTime(db,f,e),e.published_at);
      let row=await record(db,f,e);expectInstant(row.published_at,e.published_at);
      await db.query('UPDATE public.powerhouse_channel_decisions SET delivery_evidence=$1::jsonb RETURNING run_date',[JSON.stringify(e)]);
      await reconcile(db,f);row=await obligation(db);expectInstant(row.published_at,e.published_at);
      // The setup record can be losslessly serialized JSON, as in the original publisher.
      await db.query('UPDATE public.brain_records SET result=$1::jsonb RETURNING record_id',[JSON.stringify(JSON.stringify({personal_author_urn:f.author}))]);expectInstant(await provenTime(db,f,e),e.published_at);
      const late=fixture('founder','2026-12-07');await reset(db,late);const lateEvidence=nativeEvidence(late,'2026-12-06T23:30:00.000Z');expectInstant(await provenTime(db,late,lateEvidence),lateEvidence.published_at);
    });
    await t.test('native timestamp tampering, check clocks and missing exact proof remain null',async()=>{
      const f=fixture();await reset(db,f);
      const cases=[e=>e.provider='other',e=>e.provider_post_id='urn:li:share:Other',e=>e.author_urn='urn:li:person:Other',e=>e.provider_truth_verified=false,
        e=>{e.author_urn='urn:li:person:Other';e.linkedin_readback.author=e.author_urn;},
        e=>e.linkedin_readback.id='urn:li:share:Other',e=>e.linkedin_readback.author='urn:li:person:Other',e=>e.linkedin_readback.commentary='Different copy',
        e=>e.linkedin_readback.lifecycleState='DRAFT',e=>delete e.linkedin_readback.publishedAt,e=>e.linkedin_readback.publishedAt=0,
        e=>e.linkedin_readback.publishedAt=-1,e=>e.linkedin_readback.publishedAt=1.5,e=>e.linkedin_readback.publishedAt='1796113800000',
        e=>e.linkedin_readback.publishedAt=Number.MAX_SAFE_INTEGER+1,e=>e.published_at='2026-12-01',e=>e.published_at='2026-12-01T08:30:00',
        e=>e.published_at='not-a-date',e=>e.published_at='2026-12-01T09:30:00Z',e=>delete e.published_at];
      for(const mutate of cases){const e=nativeEvidence(f);mutate(e);assert.equal(await provenTime(db,f,e),null);}
      const alternate=clone(f);alternate.ref='urn:li:share:DifferentPost';
      assert.equal(await provenTime(db,alternate,nativeEvidence(alternate)),null,'An internally consistent readback cannot replace the original decision receipt');
      const clocks={...f.evidence,provider_auth_checked_at:'2026-12-01T08:30:00Z',provider_truth_checked_at:'2026-12-01T08:30:00Z',published_at:'2026-12-01T08:30:00Z'};
      assert.equal(await provenTime(db,f,clocks),null);assert.equal((await record(db,f,clocks)).published_at,null);
      const future=fixture('founder','2099-12-01');await reset(db,future);assert.equal(await provenTime(db,future,nativeEvidence(future)),null);
    });
    await t.test('the existing public-page contract supplies time only with exact full evidence',async()=>{
      const f=fixture();await reset(db,f);const e=publicEvidence(f);expectInstant(await provenTime(db,f,e),e.independent_public_published_at);
      expectInstant((await record(db,f,e)).published_at,e.independent_public_published_at);
      for(const mutate of [x=>x.public_linkedin_urn='urn:li:share:Other',x=>x.public_provider_readback_contract='other',x=>x.independent_public_source='other',
        x=>x.independent_public_author_url='https://www.linkedin.com/in/someone-else/',x=>x.independent_public_post_url='https://example.test/post',
        x=>x.independent_public_readback_verified=false,x=>x.independent_public_full_copy_matched=false,
        x=>x.readback_exact_first_85_characters_matched=false,x=>x.readback_exact_last_90_characters_matched=false,
        x=>x.independent_public_published_at='2026-12-01',x=>x.independent_public_published_at='2026-12-01T08:30:00',
        x=>x.independent_public_published_at='2026-12-02T08:30:00Z',x=>x.independent_public_published_at=null]){
        const bad=publicEvidence(f);mutate(bad);assert.equal(await provenTime(db,f,bad),null);
      }
    });
    await t.test('no missing time or metric is promoted by reconciliation and retries preserve real time',async()=>{
      const f=fixture();await reset(db,f);const e=nativeEvidence(f);delete e.linkedin_readback.publishedAt;delete e.published_at;
      await assert.rejects(record(db,f,e,'MEASURED'),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/);await assert.rejects(record(db,f,e,'LEARNED'),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/);
      assert.equal((await record(db,f,e)).published_at,null);assert.deepEqual((await obligation(db)).metrics,{views:null,likes:null,comments:null});
      const exact=nativeEvidence(f);expectInstant((await record(db,f,exact)).published_at,exact.published_at);
      const later={...f.evidence,provider_truth_checked_at:'2026-12-07T13:00:00Z'};expectInstant((await record(db,f,later)).published_at,exact.published_at);
      await db.query('UPDATE public.powerhouse_channel_decisions SET delivery_evidence=$1::jsonb RETURNING run_date',[JSON.stringify(later)]);await reconcile(db,f);expectInstant((await obligation(db)).published_at,exact.published_at);
      assert.equal((await obligation(db)).status,'PUBLISHED');assert.equal((await obligation(db)).live_proven_at,null);
    });
    await t.test('the original social callback preserves NULL-time no-op and exact provider time idempotently',async()=>{
      const f=fixture();await reset(db,f);await record(db,f);const before=await obligation(db);
      await importSocial(db,f,null);assert.deepEqual(await obligation(db),before,'NULL imported time remains the original complete no-op');
      await db.query('UPDATE public.social_posts SET published_at=$1::timestamptz RETURNING post_id',['2026-12-01T11:00:00Z']);
      let row=await obligation(db);assert.equal(row.published_at,null,'Imported timestamp without provider proof cannot create a cohort');
      assert.equal(row.status,'PUBLISHED');assert.equal(row.evidence.provider_truth_verified,false);assert.equal(row.live_proven_at,null);
      assert.deepEqual(row.metrics,{views:null,likes:null,comments:null});
      const exact=nativeEvidence(f);await db.query('UPDATE public.content_publication_obligations SET evidence=evidence||$1::jsonb RETURNING publication_date',[JSON.stringify(exact)]);
      await db.query('UPDATE public.social_posts SET published_at=$1::timestamptz RETURNING post_id',['2026-12-01T11:00:00Z']);
      expectInstant((await obligation(db)).published_at,exact.published_at,'Original proof time takes precedence over imported time');
      await db.query('UPDATE public.social_posts SET published_at=$1::timestamptz RETURNING post_id',['2026-12-01T12:00:00Z']);
      expectInstant((await obligation(db)).published_at,exact.published_at);
      await reset(db,f);await record(db,f);await db.query("UPDATE public.powerhouse_content_recommendations SET status='rejected' RETURNING recommendation_id");
      await assert.rejects(importSocial(db,f,'2026-12-01T11:00:00Z'),/LINKEDIN_PERSONAL_DISPATCH_BLOCKED/);
      await reset(db,f);await db.query("INSERT INTO public.content_publication_obligations(tenant_id,publication_date,channel,experiment_id,content_kind,status) VALUES('canonical',$1::date,'instagram','synthetic-instagram','social','APPROVED') RETURNING channel",[f.day]);
      await importSocial(db,f,'2026-12-01T11:00:00Z','instagram');
      expectInstant(await scalar(db,"SELECT published_at AS value FROM public.content_publication_obligations WHERE channel='instagram'"),'2026-12-01T11:00:00Z');
    });
    await t.test('a timestamp retained for one post cannot become the time of a different receipt',async()=>{
      const f=fixture(),other=clone(f);other.ref='urn:li:share:7531272957273227265';
      await reset(db,f);await record(db,f,nativeEvidence(f));
      assert.equal((await record(db,other,nativeEvidence(other))).published_at,null,'The original decision does not bind the replacement receipt');
      await reset(db,f);await record(db,f,nativeEvidence(f));
      const unproven={...other.evidence,provider_post_id:other.ref};
      await db.query('UPDATE public.powerhouse_channel_decisions SET delivery_ref=$1,delivery_evidence=$2::jsonb RETURNING run_date',[other.ref,JSON.stringify(unproven)]);
      await reconcile(db,f);assert.equal((await obligation(db)).published_at,null,'An unproven replacement ACK cannot inherit the prior post time');
      await reset(db,f);await record(db,f,nativeEvidence(f));await importSocial(db,other,'2026-12-01T11:00:00Z');
      assert.equal((await obligation(db)).published_at,null,'A different imported post cannot inherit the prior post time');
      const differentTime=nativeEvidence(other,'2026-12-01T10:15:00Z');
      for(const path of ['writer','reconciler','callback']){
        await reset(db,f);await record(db,f,nativeEvidence(f));
        await db.query('UPDATE public.powerhouse_channel_decisions SET delivery_ref=$1,delivery_evidence=$2::jsonb RETURNING run_date',[other.ref,JSON.stringify(differentTime)]);
        if(path==='writer')await record(db,other,differentTime);
        else if(path==='reconciler')await reconcile(db,f);
        else{
          await db.query('UPDATE public.content_publication_obligations SET evidence=evidence||$1::jsonb RETURNING publication_date',[JSON.stringify(differentTime)]);
          await importSocial(db,other,'2026-12-01T11:00:00Z');
        }
        expectInstant((await obligation(db)).published_at,differentTime.published_at,`${path} retains only the actual time of the exactly bound replacement receipt`);
      }
    });
    await t.test('failed and blocked transitions cannot retain the time of another post',async()=>{
      const f=fixture(),other=clone(f);other.ref='urn:li:share:7531272957273227265';
      const unproven={...other.evidence,provider_post_id:other.ref};
      for(const state of ['FAILED','BLOCKED']){
        await reset(db,f);const exact=nativeEvidence(f);await record(db,f,exact);
        assert.equal((await record(db,other,unproven,state)).published_at,null,`${state} clears time when the receipt changes`);
        assert.equal((await record(db,other,unproven,'PUBLISHED')).published_at,null,'Returning to PUBLISHED cannot reuse another post time');
        await reset(db,f);await record(db,f,exact);
        expectInstant((await record(db,f,f.evidence,state)).published_at,exact.published_at,`${state} retains the known time for the same receipt`);
        expectInstant((await record(db,f,f.evidence,'PUBLISHED')).published_at,exact.published_at,'The same proven post remains idempotent');
      }
    });
    await t.test('owner, ACL and state/tenant guards remain on the existing privileged functions',async()=>{
      for(const [name,signature] of Object.entries(signatures)){
        const row=(await db.query("SELECT pg_get_userbyid(proowner) AS owner,prosecdef,proconfig,has_function_privilege('anon',oid,'EXECUTE') AS anon_exec,has_function_privilege('authenticated',oid,'EXECUTE') AS auth_exec,has_function_privilege('service_role',oid,'EXECUTE') AS service_exec FROM pg_proc WHERE oid=$1::regprocedure",[signature])).rows[0];
        assert.equal(row.owner,'postgres');assert.equal(row.prosecdef,['writer','reconciler','callback'].includes(name));
        if(name!=='trigger'){assert.equal(row.anon_exec,false);assert.equal(row.auth_exec,false);assert.equal(row.service_exec,true);}
      }
      const f=fixture();await reset(db,f);await assert.rejects(record(db,f,f.evidence,'UNSUPPORTED'),/INVALID_PUBLICATION_STATE/);
      await db.query("INSERT INTO public.content_publication_obligations(tenant_id,publication_date,channel,experiment_id,content_kind,status) VALUES('canonical',$1::date,'linkedin_company','fixture-company','social','APPROVED') RETURNING channel",[f.day]);
      await assert.rejects(scalar(db,"SELECT to_jsonb(public.record_content_publication_state('canonical',$1::date,'linkedin_company','LIVE_PROVEN',NULL,NULL,'urn:li:share:123',NULL,'{}'::jsonb)) AS value",[f.day]),/LIVE_PROOF_REQUIRED|LINKEDIN_COMPANY_FRESH_ORG_OAUTH_PROOF_REQUIRED/);
      for(const role of ['anon','authenticated']){
        await assert.rejects(db.exec(`SET ROLE ${role};SELECT public.powerhouse_reconcile_content_outcomes_v1('2026-12-01');`),/permission denied/i);await db.exec('RESET ROLE;');
      }
    });
    await t.test('the original repository callback formatting is also an exact reviewed migration baseline',async()=>{
      await db.exec(`${originalTrigger}\n${originalWriter}\n${originalReconciler}\n${originalCallbackRepo}`);
      assert.equal(await scalar(db,'SELECT md5(pg_get_functiondef($1::regprocedure)) AS value',[signatures.callback]),'24bcfeb745fd1585ee2d9536bfb22dea');
      await db.exec(migration);
    });
    await t.test('a materially different original callback remains blocked by the exact precondition',async()=>{
      await db.exec(`${originalTrigger}\n${originalWriter}\n${originalReconciler}\n${originalCallback.replace("'transport_only',true","'transport_only',false")}`);
      await assert.rejects(db.exec(migration),/ORIGINAL_PERSONAL_REGISTRY_REVIEW_BASE_CHANGED: public.reconcile_social_post_publication_obligation/);
      await db.exec('ROLLBACK;');
      await db.exec(originalCallback);await db.exec(migration);
    });
  }finally{await db.close();}
});
