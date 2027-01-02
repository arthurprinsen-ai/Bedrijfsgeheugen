import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handler,normalize} from '../netlify/functions/bedrijfsrisicoscan-rapport.mjs';
const ids=['strategy','market','customers','finance','people','knowledge','process','supplier','systems','cyber','data','ai','legal','change','continuity'].flatMap(x=>[0,1,2].map(i=>`${x}-${i}`));
const form=()=>({submissionKey:'12345678-9abc-4def-8abc-1234567890ab',email:'demo@example.invalid',reportRequested:true,marketingOptIn:false,answers:ids.map(id=>({id,value:1}))});
function req(data,origin='https://www.bedrijfsgeheugen.nl'){return new Request('https://www.bedrijfsgeheugen.nl/api/bedrijfsrisicoscan-rapport',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)})}
function mock(){const calls=[],scanKeys=new Map(),leadKeys=new Map();return {calls,post:async (slug,p)=>{calls.push([slug,p]);if(slug==='powerhouse-scan-ingest'){const prior=scanKeys.get(p.submission_key);if(prior&&prior!==p.scan.request_digest)return {ok:false,status:409};scanKeys.set(p.submission_key,p.scan.request_digest);return {ok:true,body:{stored:true,scan_id:'test-scan',submission_key:p.submission_key,risk_contract:'risk-scan-v1'}}}const l=p.lead;const prior=leadKeys.get(l.idempotency_key);if(prior&&prior!==l.metadata.request_digest)return {ok:false,status:409};leadKeys.set(l.idempotency_key,l.metadata.request_digest);return {ok:true,body:{stored:true,report_request_contract:'risk-scan-v1',lead:{lead_id:'test-request',idempotency_key:l.idempotency_key}}}}}}
test('45 unique scalar answers; no fake score if all unknown/NVT',()=>{let x=normalize(form());assert.equal(x.overall,67);assert.equal(x.known,45);let f=form();f.answers.forEach((a,i)=>a.value=i%2?'?':'NVT');x=normalize(f);assert.equal(x.overall,null);assert.equal(x.known,0);assert.equal(x.unknown,22);assert.equal(x.na,23)});
test('reject missing, duplicate, malformed and out-of-range values before store',async()=>{const m=mock(),h=handler({postOriginalStore:m.post});for(const change of [f=>f.answers.pop(),f=>f.answers[1]=f.answers[0],f=>f.answers[0].value=4,f=>f.answers[0].value='0',f=>f.email='bad',f=>f.reportRequested=false,f=>f.marketingOptIn='yes']){let f=form();change(f);assert.equal((await h(req(f))).status,422)}assert.equal(m.calls.length,0)});
test('foreign origin blocked',async()=>{const m=mock();assert.equal((await handler({postOriginalStore:m.post})(req(form(),'https://example.invalid'))).status,403);assert.equal(m.calls.length,0)});
test('requires original scan and private report receipts; no PII in scan, no qualification or marketing permission',async()=>{const m=mock(),h=handler({postOriginalStore:m.post});const f=form();const result=await h(req(f));assert.equal(result.status,200);assert.deepEqual(await result.json(),{ok:true,reportReady:true,requestId:'test-request',reportVersion:'risk-scan-v1',emailVerified:false,delivery:'download'});assert.equal(m.calls.length,2);assert.equal(JSON.stringify(m.calls[0]).includes(f.email),false);const lead=m.calls[1][1].lead;assert.equal(lead.metadata.marketing_permission_verified,false);assert.equal(lead.metadata.qualification_status,'not_qualified');assert.equal(lead.metadata.email_verified,false);assert.equal(lead.metadata.purpose,'requested_report_download')});
test('same key same data repeat; changed email or answers fails closed',async()=>{const m=mock(),h=handler({postOriginalStore:m.post});assert.equal((await h(req(form()))).status,200);assert.equal((await h(req(form()))).status,200);let f=form();f.email='different@example.invalid';assert.equal((await h(req(f))).status,409);f=form();f.answers[0].value=2;assert.equal((await h(req(f))).status,409)});
test('upstream failure and old non-risk response never unlocks report',async()=>{let calls=0;const h=handler({postOriginalStore:async()=>{calls++;return {ok:true,body:{stored:true,scan_id:'old'}}}});assert.equal((await h(req(form()))).status,503);assert.equal(calls,1);const m=mock();const h2=handler({postOriginalStore:async (slug,p)=>slug==='commercial-lead-ingest'?{ok:false,status:503}:m.post(slug,p)});assert.equal((await h2(req(form()))).status,503)});

// Regression for an empty, isolated Supabase preview: RLS is not a table
// grant. Explicitly grant only the three operations used by the original
// service client; never rely on production's historical default privileges.
test('risk scan service-role table privilege migration is exact and preserves the original client deny policy',()=>{
 const raw=readFileSync(new URL('../supabase/migrations/20270102162500_risk_scan_service_role_minimum_grants.sql',import.meta.url),'utf8');
 const sql=raw.replace(/--.*$/gm,'').replace(/\s+/g,' ').trim().toLowerCase();
 assert.equal(sql,'grant select, insert, update on table public.scan_inzendingen to service_role;');
 const prior=readFileSync(new URL('../supabase/migrations/20270102161500_risk_report_scan_private_intake.sql',import.meta.url),'utf8');
 for(const role of ['anon','authenticated'])assert.match(prior,new RegExp(`alter policy scan_toevoegen_${role} on public\\.scan_inzendingen[\\s\\S]*?soort IS DISTINCT FROM 'bedrijfsrisico_scan'`));
 const edge=readFileSync(new URL('../supabase/functions/powerhouse-scan-ingest/index.ts',import.meta.url),'utf8');
 for(const operation of ['upsert','select','update'])assert.match(edge,new RegExp(`from\\('scan_inzendingen'\\)\\.${operation}\\(`));
 assert.doesNotMatch(edge,/from\('scan_inzendingen'\)\.delete\(/);
});
test('scan store role permission failure cannot create a private report lead or unlock the PDF',async()=>{
 const calls=[];
 const h=handler({postOriginalStore:async(slug,payload)=>{calls.push([slug,payload]);return {ok:false,status:403,body:{error:'RISK_SCAN_STORE_FAILED'}}}});
 const res=await h(req(form()));assert.equal(res.status,503);assert.equal(calls.length,1);assert.equal(calls[0][0],'powerhouse-scan-ingest');
 const result=await res.json();assert.equal(result.ok,false);assert.equal(result.error,'SCAN_RECEIPT_REQUIRED');assert.equal(result.reportReady,undefined);
});
