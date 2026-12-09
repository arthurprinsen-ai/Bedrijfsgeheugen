import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {randomBytes,createHash} from 'node:crypto';

const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
const original=read('supabase/migrations/20261203190947_linkedin_single_image_publication_binding_v1.sql');
const migration=read('supabase/migrations/20261207131500_linkedin_document_capability_binding.sql');
const signatures={
  document:'public.powerhouse_linkedin_document_binding_v1(date,text,text,text,text,jsonb,jsonb)',
  image:'public.powerhouse_linkedin_single_image_binding_v1(date,text,text,text,text,jsonb,jsonb)',
  issue:'public.powerhouse_issue_social_publish_capability_v1(date,text,text,text,text,text)',
  consume:'public.powerhouse_consume_social_publish_capability_v1(text,date,text,text,text,text,text,text)',
};
function functionSource(source,name){
  const found=source.match(new RegExp(`create or replace function public\\.${name}\\b[\\s\\S]+?as (\\$[a-z_]*\\$)[\\s\\S]+?\\1\\s*;`,'i'));
  assert.ok(found,`Canonical function ${name} is present`);
  return found[0];
}
test('document authority extends only the existing issue/consume path with restricted EXECUTE',()=>{
  assert.deepEqual([...migration.matchAll(/CREATE OR REPLACE FUNCTION public\.(\w+)/gi)].map(m=>m[1]),[
    'powerhouse_linkedin_document_binding_v1','powerhouse_issue_social_publish_capability_v1','powerhouse_consume_social_publish_capability_v1']);
  let rest=migration;
  for(const name of ['document','issue','consume'])for(const acl of [
    `REVOKE ALL ON FUNCTION ${signatures[name]} FROM PUBLIC, anon, authenticated;`,
    `GRANT EXECUTE ON FUNCTION ${signatures[name]} TO service_role;`,
  ]){assert.equal(rest.split(acl).length,2);rest=rest.replace(acl,'');}
  assert.doesNotMatch(rest,/\b(?:CREATE TABLE|CREATE TRIGGER|CREATE POLICY|ALTER ROLE|ALTER TABLE|GRANT|REVOKE|cron\.)\b/i);
  const oldIssue=functionSource(original,'powerhouse_issue_social_publish_capability_v1');
  const newIssue=functionSource(migration,'powerhouse_issue_social_publish_capability_v1');
  const instagram=s=>s.slice(s.indexOf("  if p_channel='instagram_company' then"),s.indexOf('  elsif '));
  assert.equal(instagram(newIssue),instagram(oldIssue),'Instagram media authorization remains unchanged');
  assert.doesNotMatch(migration,/(?:CREATE OR REPLACE|ALTER|DROP) FUNCTION public\.powerhouse_linkedin_single_image_binding_v1\b/i);
});

const modulePath=process.env.LINKEDIN_DOCUMENT_TEST_PGLITE_MODULE;
const cryptoModulePath=process.env.LINKEDIN_DOCUMENT_TEST_PGCRYPTO_MODULE;
const databaseUrl=process.env.LINKEDIN_DOCUMENT_TEST_DATABASE_URL;
const requirePostgres=process.env.LINKEDIN_DOCUMENT_REQUIRE_POSTGRES==='1'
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
  const dbName=`linkedin_document_${randomBytes(8).toString('hex')}`;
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

// Isolated synthetic rows use the live three-table column and index contracts.
const fixtureSchema="DO $roles$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role; END IF; END $roles$;\nCREATE SCHEMA extensions;\nCREATE EXTENSION pgcrypto WITH SCHEMA extensions;\nCREATE TABLE public.powerhouse_channel_decisions(\n  run_date date NOT NULL,\n  channel text NOT NULL,\n  decision text NOT NULL,\n  state text DEFAULT 'decided'::text NOT NULL,\n  priority numeric,\n  confidence numeric,\n  topic_key text,\n  content_key text,\n  rationale text NOT NULL,\n  scheduled_for timestamp with time zone,\n  delivery_ref text,\n  delivery_evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  learning_evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  source_recommendation_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL\n);\nCREATE TABLE public.powerhouse_content_artifacts(\n  run_date date NOT NULL,\n  channel text NOT NULL,\n  artifact_type text NOT NULL,\n  title text,\n  body text NOT NULL,\n  cta text,\n  content_brief text,\n  generation_evidence jsonb DEFAULT '{}'::jsonb NOT NULL,\n  status text DEFAULT 'content_ready'::text NOT NULL,\n  created_at timestamp with time zone DEFAULT now() NOT NULL,\n  updated_at timestamp with time zone DEFAULT now() NOT NULL\n);\nCREATE TABLE public.powerhouse_social_publish_capabilities_v1(\n  capability_id uuid DEFAULT gen_random_uuid() NOT NULL,\n  token_hash text NOT NULL,\n  run_date date NOT NULL,\n  channel text NOT NULL,\n  channel_id text NOT NULL,\n  content_id text NOT NULL,\n  obligation_id text NOT NULL,\n  final_text_hash text NOT NULL,\n  final_media_sha256 text DEFAULT ''::text NOT NULL,\n  policy_version text NOT NULL,\n  issued_at timestamp with time zone DEFAULT now() NOT NULL,\n  expires_at timestamp with time zone NOT NULL,\n  consumed_at timestamp with time zone,\n  consumed_by text,\n  revoked_at timestamp with time zone,\n  evidence jsonb DEFAULT '{}'::jsonb NOT NULL\n);\nCREATE UNIQUE INDEX powerhouse_channel_decisions_pkey ON public.powerhouse_channel_decisions USING btree (run_date, channel);\nCREATE INDEX powerhouse_channel_decisions_state_idx ON public.powerhouse_channel_decisions USING btree (run_date, state, decision);\nCREATE UNIQUE INDEX powerhouse_content_artifacts_pkey ON public.powerhouse_content_artifacts USING btree (run_date, channel);\nCREATE INDEX powerhouse_content_artifacts_status_idx ON public.powerhouse_content_artifacts USING btree (run_date, status, channel);\nCREATE UNIQUE INDEX powerhouse_social_publish_capabilities_v1_one_active_day_channe ON public.powerhouse_social_publish_capabilities_v1 USING btree (run_date, channel) WHERE (revoked_at IS NULL);\nCREATE UNIQUE INDEX powerhouse_social_publish_capabilities_v1_pkey ON public.powerhouse_social_publish_capabilities_v1 USING btree (capability_id);\nCREATE UNIQUE INDEX powerhouse_social_publish_capabilities_v1_token_hash_key ON public.powerhouse_social_publish_capabilities_v1 USING btree (token_hash);\n";
const hash=value=>createHash('sha256').update(value).digest('hex');
const ids={linkedin_personal:'6a70381699afb44349f0fb35',linkedin_company:'6a70381699afb44349f0fb36',instagram_company:'6a70384d99afb44349f0fba9'};
const clone=value=>JSON.parse(JSON.stringify(value));
function fixture(channel='linkedin_personal',kind='document'){
  const body=channel==='linkedin_personal'?'Ik merkte dat ik mijn eerste keuze moest bijstellen.\n\nWat zou jij doen?':'Een ondernemer moet vandaag kiezen tussen twee concrete problemen.';
  const f={day:'2026-12-07',channel,id:ids[channel],body,textHash:hash(body),mediaHash:kind==='text'?'':hash(`synthetic-${kind}-bytes`),policy:'social-publication-authority-v1'};
  f.generation={content_id:'synthetic-personal-story-distinct-from-recommendation',final_copy_approved:true};
  f.delivery={pre_publish_gate:'passed',final_text_hash:f.textHash,independent_final_review_verified:true,reviewed_text_hash:f.textHash};
  if(kind==='document'){
    const sourceId='11111111-2222-4333-8444-555555555555',sourceRevision=hash('synthetic-current-recommendation');
    const manifest={contract:'LINKEDIN-DOCUMENT-MANIFEST-v1',run_date:f.day,channel,channel_id:f.id,
      final_text_hash:f.textHash,final_media_sha256:f.mediaHash,mime_type:'application/pdf',provider_document_urn:'urn:li:document:SyntheticDocument',
      author_urn:channel==='linkedin_personal'?'urn:li:person:SyntheticAuthor':'urn:li:organization:18234216',title:'Een concrete afweging',page_count:3,
      template_version:'LINKEDIN-APPROVED-COPY-PDF-v1',source_id:sourceId,source_revision:sourceRevision};
    f.generation.original_editorial_strategy={contract:'ORIGINAL_LINKEDIN_EDITORIAL_DECISION-v1',sourceId,sourceRevision,channel,runDate:f.day,draft_body_sha256:f.textHash,selection:{format:'carrousel'}};
    f.generation.linkedin_document_preparation_intent={contract:'LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1',run_date:f.day,channel,
      source_id:sourceId,source_revision:sourceRevision,final_text_hash:f.textHash,template_version:'LINKEDIN-APPROVED-COPY-PDF-v1',editorial_format:'carrousel'};
    f.generation.linkedin_document_manifest=manifest;
    f.delivery.linkedin_document_review={contract:'LINKEDIN-INDEPENDENT-DOCUMENT-REVIEW-v1',approved:true,exact_file_bytes_verified:true,rendered_from_approved_copy:true,approved_manifest:clone(manifest)};
  }else if(kind==='image'){
    const manifest={contract:'LINKEDIN-SINGLE-IMAGE-MANIFEST-v1',run_date:f.day,channel,channel_id:f.id,final_text_hash:f.textHash,final_media_sha256:f.mediaHash,mime_type:'image/png',provider_image_urn:'urn:li:image:SyntheticImage'};
    f.generation.linkedin_image_manifest=manifest;
    f.delivery.linkedin_image_review={contract:'LINKEDIN-INDEPENDENT-IMAGE-REVIEW-v1',approved:true,exact_file_bytes_verified:true,approved_manifest:clone(manifest)};
  }else if(kind==='instagram'){
    f.policy='instagram-mira-reel-only-v3';
    f.generation.instagram_media_proof={media_type:'reel',exact_final_media_proven:true,final_media_sha256:f.mediaHash,mira_gate_result:'PASS',media_provider:'openart',
      instagram_visual:{verified:true,semantic_verified:true,evidence_method:'vision',mira_present:true,mira_central_subject:true,daily_life_scene:true,text_dominant:false,brand_template_dominant:false,identity_class:'mira_daily_life',width:1080,height:1920}};
  }
  return f;
}
async function scalar(db,sql,args=[]){return (await db.query(sql,args)).rows[0].value;}
async function reset(db,f){
  await db.exec('TRUNCATE public.powerhouse_social_publish_capabilities_v1,public.powerhouse_content_artifacts,public.powerhouse_channel_decisions;');
  await db.query(`INSERT INTO public.powerhouse_content_artifacts(run_date,channel,artifact_type,body,generation_evidence) VALUES($1::date,$2,'linkedin_post',$3,$4::jsonb) RETURNING run_date`,[f.day,f.channel,f.body,JSON.stringify(f.generation)]);
  await db.query(`INSERT INTO public.powerhouse_channel_decisions(run_date,channel,decision,state,rationale,delivery_evidence) VALUES($1::date,$2,'publish','dispatching','Synthetic isolated regression',$3::jsonb) RETURNING run_date`,[f.day,f.channel,JSON.stringify(f.delivery)]);
}
async function persist(db,f){
  await db.query('UPDATE public.powerhouse_content_artifacts SET body=$3,generation_evidence=$4::jsonb WHERE run_date=$1::date AND channel=$2 RETURNING run_date',[f.day,f.channel,f.body,JSON.stringify(f.generation)]);
  await db.query('UPDATE public.powerhouse_channel_decisions SET delivery_evidence=$3::jsonb WHERE run_date=$1::date AND channel=$2 RETURNING run_date',[f.day,f.channel,JSON.stringify(f.delivery)]);
}
const issue=(db,f)=>scalar(db,'SELECT public.powerhouse_issue_social_publish_capability_v1($1::date,$2,$3,$4,$5,$6) AS value',[f.day,f.channel,f.id,f.textHash,f.mediaHash,f.policy]);
const consume=(db,f,token)=>scalar(db,'SELECT public.powerhouse_consume_social_publish_capability_v1($1,$2::date,$3,$4,$5,$6,$7,$8) AS value',[token,f.day,f.channel,f.id,f.textHash,f.mediaHash,f.policy,'powerhouse-social-publisher']);
const binding=(db,f)=>scalar(db,'SELECT public.powerhouse_linkedin_document_binding_v1($1::date,$2,$3,$4,$5,$6::jsonb,$7::jsonb) AS value',[f.day,f.channel,f.id,f.textHash,f.mediaHash,JSON.stringify(f.generation),JSON.stringify(f.delivery)]);

test('real PostgreSQL replays document authorization, immutable bindings, replay and existing transports',{skip:!pgConfigured&&!requirePostgres},async t=>{
  assert.ok(pgConfigured,'LINKEDIN_DOCUMENT_TEST_DATABASE_URL or genuine PGlite+pgcrypto modules are required');
  const db=await openDatabase();
  try{
    await db.exec(fixtureSchema);
    await db.exec(original);
    // Live catalog readback: postgres/service_role-only, including the existing image helper.
    for(const signature of [signatures.image,signatures.issue,signatures.consume])
      await db.exec(`REVOKE ALL ON FUNCTION ${signature} FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION ${signature} TO service_role;`);
    const beforeImageAcl=await scalar(db,'SELECT proacl::text AS value FROM pg_proc WHERE oid=$1::regprocedure',[signatures.image]);
    const beforeImage=await scalar(db,"SELECT pg_get_functiondef($1::regprocedure) AS value",[signatures.image]);
    await t.test('the original implementation rejects the same approved PDF fixture',async()=>{
      const f=fixture();await reset(db,f);
      const receipt=await issue(db,f);
      assert.equal(receipt.authorized,false);
      assert.equal(receipt.reason,'LINKEDIN_EXACT_IMAGE_REVIEW_REQUIRED');
      assert.equal(await scalar(db,'SELECT count(*)::int AS value FROM public.powerhouse_social_publish_capabilities_v1'),0);
    });
    await db.exec(migration);
    assert.equal(await scalar(db,'SELECT pg_get_functiondef($1::regprocedure) AS value',[signatures.image]),beforeImage);
    assert.equal(await scalar(db,'SELECT proacl::text AS value FROM pg_proc WHERE oid=$1::regprocedure',[signatures.image]),beforeImageAcl);
    await t.test('both channel documents retain source identity and issue one current immutable capability',async()=>{
      for(const channel of ['linkedin_personal','linkedin_company']){
        const f=fixture(channel);await reset(db,f);assert.equal(await binding(db,f),true);
        const receipt=await issue(db,f);assert.equal(receipt.authorized,true);assert.match(receipt.token,/^[0-9a-f]{64}$/);
        const row=(await db.query('SELECT content_id,evidence,final_media_sha256 FROM public.powerhouse_social_publish_capabilities_v1')).rows[0];
        assert.equal(row.content_id,f.generation.content_id);
        assert.notEqual(row.content_id,f.generation.linkedin_document_manifest.source_id);
        assert.deepEqual(row.evidence.linkedin_document_manifest,f.generation.linkedin_document_manifest);
        assert.equal(row.evidence.linkedin_image_manifest,undefined);
        assert.equal(row.final_media_sha256,f.mediaHash);
        assert.equal((await issue(db,f)).reason,'DAILY_CHANNEL_PUBLICATION_ALREADY_CLAIMED');
        assert.equal(await consume(db,f,receipt.token),true);assert.equal(await consume(db,f,receipt.token),false);
        assert.equal((await issue(db,f)).reason,'DAILY_CHANNEL_PUBLICATION_ALREADY_CONSUMED');
      }
    });
    await t.test('malformed or stale document, review, source and intent bindings fail closed',async()=>{
      const cases=[
        ['missing manifest',f=>delete f.generation.linkedin_document_manifest],
        ['manifest string',f=>f.generation.linkedin_document_manifest='invalid'],
        ['image ambiguity',f=>f.generation.linkedin_image_manifest={}],
        ['null image presence',f=>f.generation.linkedin_image_manifest=null],
        ['malformed image presence',f=>f.generation.linkedin_image_manifest='invalid'],
        ['image intent presence',f=>f.generation.linkedin_image_preparation_intent={}],
        ['null image intent presence',f=>f.generation.linkedin_image_preparation_intent=null],
        ['copy not approved',f=>f.generation.final_copy_approved=false],
        ['copy string boolean',f=>f.generation.final_copy_approved='true'],
        ['missing review',f=>delete f.delivery.linkedin_document_review],
        ['review denied',f=>f.delivery.linkedin_document_review.approved=false],
        ['review string boolean',f=>f.delivery.linkedin_document_review.approved='true'],
        ['bytes unverified',f=>f.delivery.linkedin_document_review.exact_file_bytes_verified=false],
        ['render unverified',f=>f.delivery.linkedin_document_review.rendered_from_approved_copy=false],
        ['independent review absent',f=>delete f.delivery.independent_final_review_verified],
        ['stale review hash',f=>f.delivery.reviewed_text_hash=hash('changed')],
        ['gate denied',f=>f.delivery.pre_publish_gate='blocked'],
        ['strategy contract',f=>f.generation.original_editorial_strategy.contract='invalid'],
        ['strategy source',f=>f.generation.original_editorial_strategy.sourceId='different'],
        ['strategy revision',f=>f.generation.original_editorial_strategy.sourceRevision=hash('different')],
        ['strategy day',f=>f.generation.original_editorial_strategy.runDate='2026-12-06'],
        ['strategy channel',f=>f.generation.original_editorial_strategy.channel='linkedin_company'],
        ['strategy body',f=>f.generation.original_editorial_strategy.draft_body_sha256=hash('different')],
        ['strategy format',f=>f.generation.original_editorial_strategy.selection.format='tekstpost'],
        ['intent contract',f=>f.generation.linkedin_document_preparation_intent.contract='invalid'],
        ['intent source',f=>f.generation.linkedin_document_preparation_intent.source_id='different'],
        ['intent revision',f=>f.generation.linkedin_document_preparation_intent.source_revision=hash('different')],
        ['intent day',f=>f.generation.linkedin_document_preparation_intent.run_date='2026-12-06'],
        ['intent channel',f=>f.generation.linkedin_document_preparation_intent.channel='linkedin_company'],
        ['intent body',f=>f.generation.linkedin_document_preparation_intent.final_text_hash=hash('different')],
        ['intent template',f=>f.generation.linkedin_document_preparation_intent.template_version='other'],
        ['intent format',f=>f.generation.linkedin_document_preparation_intent.editorial_format='tekstpost'],
        ['empty media hash',f=>f.mediaHash=''],
        ['null media hash',f=>f.mediaHash=null],
        ['wrong channel ID',f=>f.id=ids.linkedin_company],
        ['wrong day',f=>f.day='2026-12-06'],
      ];
      const malformed={contract:'wrong',mime_type:'image/png',provider_document_urn:'urn:li:image:Wrong',author_urn:'urn:li:organization:1234',title:' ',page_count:1,source_id:'',source_revision:'not-a-sha',template_version:'unapproved',channel_id:'other',final_text_hash:hash('wrong'),final_media_sha256:hash('wrong')};
      for(const [key,value] of Object.entries(malformed))cases.push([`manifest ${key}`,f=>{f.generation.linkedin_document_manifest[key]=value;f.delivery.linkedin_document_review.approved_manifest=clone(f.generation.linkedin_document_manifest);}]);
      for(const pages of [0,13,2.5,'3',null])cases.push([`page bound ${JSON.stringify(pages)}`,f=>{f.generation.linkedin_document_manifest.page_count=pages;f.delivery.linkedin_document_review.approved_manifest=clone(f.generation.linkedin_document_manifest);}]);
      cases.push(['overlong title',f=>{f.generation.linkedin_document_manifest.title='x'.repeat(201);f.delivery.linkedin_document_review.approved_manifest=clone(f.generation.linkedin_document_manifest);}]);
      for(const [name,mutate] of cases){const f=fixture();mutate(f);assert.equal(await binding(db,f),false,name);}
      for(const key of ['linkedin_document_manifest','linkedin_document_preparation_intent']){
        const f=fixture();delete f.generation[key];f.mediaHash='';await reset(db,f);
        assert.equal((await issue(db,f)).reason,'LINKEDIN_EXACT_DOCUMENT_REVIEW_REQUIRED',`${key} cannot fall back to text`);
      }
    });
    await t.test('a matching review cannot authorize a different company organization',async()=>{
      const f=fixture('linkedin_company');f.generation.linkedin_document_manifest.author_urn='urn:li:organization:999';
      f.delivery.linkedin_document_review.approved_manifest=clone(f.generation.linkedin_document_manifest);
      assert.equal(await binding(db,f),false);await reset(db,f);
      assert.equal((await issue(db,f)).reason,'LINKEDIN_EXACT_DOCUMENT_REVIEW_REQUIRED');
      assert.equal(await scalar(db,'SELECT count(*)::int AS value FROM public.powerhouse_social_publish_capabilities_v1'),0);
    });
    await t.test('token request mismatches do not consume the original claim',async()=>{
      const f=fixture();await reset(db,f);const receipt=await issue(db,f);
      for(const delta of [{day:'2026-12-06'},{channel:'linkedin_company'},{id:ids.linkedin_company},{textHash:hash('x')},{mediaHash:hash('x')},{policy:'different'}])
        assert.equal(await consume(db,{...f,...delta},receipt.token),false);
      assert.equal(await consume(db,f,'wrong-token'),false);
      assert.equal(await scalar(db,'SELECT count(*)::int AS value FROM public.powerhouse_social_publish_capabilities_v1 WHERE consumed_at IS NOT NULL'),0);
      assert.equal(await consume(db,f,receipt.token),true);
    });
    await t.test('post-issue artifact, review, source, author and document changes cannot reuse a token',async()=>{
      const mutations=[
        f=>f.body+=' Changed after review.',
        f=>f.delivery.linkedin_document_review.approved=false,
        f=>f.generation.original_editorial_strategy.sourceRevision=hash('changed source'),
        f=>f.generation.linkedin_document_preparation_intent.final_text_hash=hash('changed intent'),
        f=>{f.generation.linkedin_document_manifest.provider_document_urn='urn:li:document:AnotherDocument';f.delivery.linkedin_document_review.approved_manifest=clone(f.generation.linkedin_document_manifest);},
        f=>{f.generation.linkedin_document_manifest.author_urn='urn:li:person:AnotherAuthor';f.delivery.linkedin_document_review.approved_manifest=clone(f.generation.linkedin_document_manifest);},
        f=>{f.generation.linkedin_document_manifest.title='Different title';f.delivery.linkedin_document_review.approved_manifest=clone(f.generation.linkedin_document_manifest);},
      ];
      for(const mutate of mutations){
        const f=fixture();await reset(db,f);const receipt=await issue(db,f),changed=clone(f);mutate(changed);await persist(db,changed);
        assert.equal(await consume(db,f,receipt.token),false);await persist(db,f);assert.equal(await consume(db,f,receipt.token),true);
      }
      const f=fixture();await reset(db,f);const receipt=await issue(db,f);
      for(const state of ['scheduled','published','blocked']){
        await db.query('UPDATE public.powerhouse_channel_decisions SET state=$1 RETURNING state',[state]);assert.equal(await consume(db,f,receipt.token),false);
      }
      await db.exec("UPDATE public.powerhouse_channel_decisions SET state='dispatching',decision='skip';");assert.equal(await consume(db,f,receipt.token),false);
      await db.exec("UPDATE public.powerhouse_channel_decisions SET decision='publish';");assert.equal(await consume(db,f,receipt.token),true);
    });
    await t.test('expiry, revocation and concurrent consumption preserve one-use behavior',async()=>{
      const f=fixture();await reset(db,f);const expired=await issue(db,f);
      await db.exec("UPDATE public.powerhouse_social_publish_capabilities_v1 SET expires_at=now()-interval '1 second';");
      assert.equal(await consume(db,f,expired.token),false);const renewed=await issue(db,f);assert.equal(renewed.authorized,true);
      const old=(await db.query('SELECT revoked_at,evidence FROM public.powerhouse_social_publish_capabilities_v1 WHERE capability_id=$1::uuid',[expired.capability_id])).rows[0];
      assert.ok(old.revoked_at);assert.equal(old.evidence.revocation_reason,'EXPIRED_UNCONSUMED_LEASE_AUTO_REVOKED');
      assert.equal(await consume(db,f,expired.token),false);
      const results=await Promise.all([consume(db,f,renewed.token),consume(db,f,renewed.token)]);assert.deepEqual(results.sort(),[false,true]);
      await reset(db,f);const revoked=await issue(db,f);await db.exec('UPDATE public.powerhouse_social_publish_capabilities_v1 SET revoked_at=now();');assert.equal(await consume(db,f,revoked.token),false);
    });
    await t.test('image and text remain executable on both LinkedIn channels',async()=>{
      for(const channel of ['linkedin_personal','linkedin_company'])for(const kind of ['image','text']){
        const f=fixture(channel,kind);await reset(db,f);const receipt=await issue(db,f);assert.equal(receipt.authorized,true,`${channel} ${kind}`);
        assert.equal(await consume(db,f,receipt.token),true);assert.equal(await consume(db,f,receipt.token),false);
      }
      const f=fixture('linkedin_company','image');await reset(db,f);const receipt=await issue(db,f);
      f.generation.linkedin_image_manifest.provider_image_urn='urn:li:image:Changed';f.delivery.linkedin_image_review.approved_manifest=clone(f.generation.linkedin_image_manifest);await persist(db,f);
      assert.equal(await consume(db,f,receipt.token),false,'Existing immutable image-manifest binding remains enforced');
    });
    await t.test('text/image claims cannot be downgraded after a document plan appears',async()=>{
      for(const channel of ['linkedin_personal','linkedin_company'])for(const kind of ['text','image'])for(const key of ['linkedin_document_preparation_intent','linkedin_document_manifest'])for(const value of [null,{},'malformed']){
        const f=fixture(channel,kind);await reset(db,f);const receipt=await issue(db,f);assert.equal(receipt.authorized,true);
        f.generation[key]=value;await persist(db,f);assert.equal(await consume(db,f,receipt.token),false,`${channel} ${kind} ${key} cannot reuse the old claim`);
        delete f.generation[key];await persist(db,f);assert.equal(await consume(db,f,receipt.token),true,'The unchanged original transport remains valid');
      }
    });
    await t.test('Instagram remains behind the original exact Mira reel proof',async()=>{
      const f=fixture('instagram_company','instagram');await reset(db,f);const receipt=await issue(db,f);assert.equal(receipt.authorized,true);assert.equal(await consume(db,f,receipt.token),true);
      for(const mutate of [x=>x.policy='wrong',x=>x.generation.instagram_media_proof.mira_gate_result='FAIL',x=>x.generation.instagram_media_proof.instagram_visual.width=1200,x=>x.generation.instagram_media_proof.media_provider='other']){
        const bad=fixture('instagram_company','instagram');mutate(bad);await reset(db,bad);assert.equal((await issue(db,bad)).authorized,false);
      }
    });
    await t.test('owner, SECURITY DEFINER and service-role-only ACLs are unchanged',async()=>{
      for(const [name,signature] of Object.entries(signatures)){
        const row=(await db.query(`SELECT pg_get_userbyid(proowner) AS owner,prosecdef,provolatile,proconfig,has_function_privilege('anon',oid,'EXECUTE') AS anon_exec,has_function_privilege('authenticated',oid,'EXECUTE') AS auth_exec,has_function_privilege('service_role',oid,'EXECUTE') AS service_exec FROM pg_proc WHERE oid=$1::regprocedure`,[signature])).rows[0];
        assert.equal(row.owner,'postgres');assert.equal(row.anon_exec,false);assert.equal(row.auth_exec,false);assert.equal(row.service_exec,true,`${name} service-role privilege`);
        assert.equal(row.prosecdef,['issue','consume'].includes(name));
        assert.deepEqual(row.proconfig,['issue','consume'].includes(name)?['search_path=public, pg_catalog']:['search_path=""']);
      }
      for(const role of ['anon','authenticated']){
        await assert.rejects(db.exec(`SET ROLE ${role};SELECT public.powerhouse_issue_social_publish_capability_v1('2026-12-07','linkedin_personal','${ids.linkedin_personal}','${hash('x')}','','policy');`),/permission denied/i);
        await db.exec('RESET ROLE;');
      }
    });
  }finally{await db.close();}
});
