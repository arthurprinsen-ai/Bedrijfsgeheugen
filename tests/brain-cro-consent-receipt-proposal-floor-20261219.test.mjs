import {runPricingCycle} from '../supabase/functions/bg-experimentcyclus/controlled-pricing.mjs';
import {loadOriginalCroHandoffIntake} from '../supabase/functions/bg-experimentcyclus/original-cro-handoff-intake.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {selectReceiptSessionPages,proposalFitsReceiptFloor,MIN_RECEIPT_SESSIONS,PRECHECK_CONTRACT} from '../supabase/functions/bg-experimentcyclus/eligible-pages.mjs';
const now=Date.parse('2026-12-19T17:00:00Z');
const DAY=86400000;
const proof=(max,pages=[],time=now)=>({contract:PRECHECK_CONTRACT,window_start:new Date(Math.floor(time/DAY)*DAY-28*DAY).toISOString(),window_end:new Date(Math.floor(time/DAY)*DAY).toISOString(),minimum_sessions:100,maximum_observed_sessions:max,pages});
const row=(pad,n)=>({pad,consented_receipt_sessions:n});
const measured=[{pad:'/404',bezoeken:10000},{pad:'/prijzen',bezoeken:661},{pad:'/product',bezoeken:237}];
const validProposal={hypothese:'CTA hoger verhoogt gesprekken',onderdeel:'site',pagina:'/prijzen',controle:'Bestaande CTA',variant:'CTA hoger',meetpunt:'gesprek',min_steekproef:50,looptijd_dagen:28,onderbouwing:'synthetische fixture'};
const select=(p,m=measured)=>selectReceiptSessionPages(p,m,now);

test('current production-like observation 4 eligible tab sessions never reaches a paid proposal',()=>{
 const s=select(proof(4));assert.equal(s.status,'INSUFFICIENT_CONSENTED_PAGE_TRAFFIC');assert.equal(s.maximumObservedSessions,4);assert.deepEqual(s.pages,[]);
});
test('only matching canonical allowed pages enter proposal context; raw 404 traffic excluded',()=>{
 const s=select(proof(140,[row('/prijzen',140)]));assert.equal(s.status,'COARSE_FLOOR_MET');assert.deepEqual(s.pages.map(p=>p.pad),['/prijzen']);
 assert.equal(s.pages[0].consented_receipt_sessions_28d,140);assert.equal(s.reason,'PROSPECTIVE_DESIGN_AND_ASSIGNMENT_STILL_REQUIRED');
});
test('stale, invalid, duplicate, inconsistent and unknown page evidence fail closed',()=>{
 for(const p of [null,{...proof(140,[row('/prijzen',140)]),window_end:'2026-12-18T00:00:00Z'},proof(140,[row('/prijzen',140),row('/prijzen',140)]),proof(140,[row('/404',140)]),proof(140,[row('/intern/meetoverzicht',140)]),proof(140,[]),proof(140,[row('/missing',140)]),proof(140,[row('/prijzen',139)]),proof(140,[row('/prijzen','140')])]){
  assert.equal(select(p).status,'MEASUREMENT_REPAIR_REQUIRED');
 }
});
test('proposal floor rejects insufficient duration, wrong page and arbitrary sample values',()=>{
 const s=select(proof(140,[row('/prijzen',140)]));assert.equal(proposalFitsReceiptFloor(validProposal,s),true);
 for(const v of [{pagina:'/product'},{min_steekproef:49},{min_steekproef:501},{min_steekproef:100},{looptijd_dagen:7},{looptijd_dagen:61}])assert.equal(proposalFitsReceiptFloor({...validProposal,...v},s),false);
});
const edge=readFileSync(new URL('../supabase/functions/bg-experimentcyclus/index.ts',import.meta.url),'utf8');
const sql=readFileSync(new URL('../supabase/migrations/20261220110000_cro_consent_receipt_proposal_floor_v1.sql',import.meta.url),'utf8');
test('SQL adds read-only branch with exact source lock and preserves proposal-only original path',()=>{
 assert.match(sql,/15fed100e19aeb5a8b7338925bfd4009/);assert.equal((sql.match(/\$function\$/g)||[]).length,2);
 const start=sql.indexOf("elsif p_actie = 'eligible_pages' then"),end=sql.indexOf("elsif p_actie = 'voorstellen' then");assert.ok(start>0&&end>start);
 const branch=sql.slice(start,end);
 for(const fragment of ["count(distinct sessie)","not is_robot", "gebied = 'site'","gebeurtenis = 'pagina'","toestemming is true","nullif(btrim(event_uid), '') is not null","nullif(btrim(sessie), '') is not null","consented_receipt_sessions >= 100","limit 25"] )assert.ok(branch.includes(fragment),fragment);
 assert.doesNotMatch(branch,/\b(insert|update|delete|grant|execute|cron\.schedule)\b/i);
 assert.match(sql,/'PLANNED', now\(\), now\(\), now\(\)/);assert.equal((sql.match(/insert into public.social_experiments/g)||[]).length,1);
 assert.match(sql,/REVOKE ALL ON FUNCTION public\.bg_experimentcyclus_poort\(text,jsonb\) FROM PUBLIC, anon, authenticated/);
 assert.doesNotMatch(sql,/cron\.schedule|set\s+(local\s+)?statement_timeout|\bGRANT\b/i);
});
// Execute the actual stripped Edge handler with an entirely local synthetic provider and DB.
// Every RPC and HTTP call is captured; no real environment or network is consulted.
const javascript=stripTypeScriptTypes(edge).replace(/^import .*?;\s*$/gm,'');
async function runWorker({receipt=proof(4,[],Date.now()),proposal=validProposal,lopend=[],visitors=700,errorReceipt=false,handoffRows=[],handoffError=false}={}){
 const calls=[],intakeReads=[];let handler;let providerContext;let proofDetail;
 const fakeDb={rpc:async(name,args)=>{
  calls.push([name,args.p_actie||args.p_bron||args.p_naam]);
  if(name==='bg_bewijs'){proofDetail=args.p_detail;return {data:true};}
  if(name==='bg_geheim')return {data:'SYNTHETIC_OFFLINE_ONLY'};
  if(name!=='bg_experimentcyclus_poort')throw Error('UNEXPECTED_RPC');
  if(args.p_actie==='beoordelen')return {data:[]};
  if(args.p_actie==='data')return {data:{meet:{totaal:{bezoekers:visitors},paginas:measured,knoppen:[{pad:'/404'},{pad:'/prijzen'}],formulieren:[{pad:'/product'},{pad:'/prijzen'}]},cyclus:{experimenten:lopend}}};
  if(args.p_actie==='eligible_pages')return errorReceipt?{error:{message:'unavailable'}}:{data:receipt};
  if(args.p_actie==='voorstellen')return {data:{experiment_id:'SYNTHETIC-PLAN'}};
  throw Error('UNEXPECTED_ACTION');
 },from:(table)=>{
  if(table==='powerhouse_runtime_events'){
   intakeReads.push(['from',table]);
   const query={};
   for(const method of ['select','eq','in','order'])query[method]=(...args)=>{intakeReads.push([method,...args]);return query;};
   query.limit=async(n)=>{intakeReads.push(['limit',n]);return handoffError?{error:{message:'unavailable'}}:{data:handoffRows};};
   return query;
  }
  calls.push(['GOVERNANCE']);const chain={select:()=>chain,eq:()=>chain,maybeSingle:async()=>({data:{model_id:'stub',lifecycle_status:'ACTIVE',approved:true,provider:'OpenAI'}})};return chain;}};
 const fakeFetch=async(_url,req)=>{calls.push(['OFFLINE_PROVIDER_STUB']);providerContext=JSON.parse(JSON.parse(req.body).messages[1].content);return new Response(JSON.stringify({choices:[{message:{tool_calls:[{type:'function',function:{name:'voorstel',arguments:JSON.stringify(proposal)}}]}}]}));};
 const Deno={env:{get:()=> 'OFFLINE_STUB'},serve:f=>{handler=f;}};
 new Function('Deno','createClient','toChatShape','toResponsesRequest','fetch','MIN_RECEIPT_SESSIONS','selectReceiptSessionPages','proposalFitsReceiptFloor','runPricingCycle','loadOriginalCroHandoffIntake',javascript)(Deno,()=>fakeDb,x=>x,x=>x,fakeFetch,MIN_RECEIPT_SESSIONS,selectReceiptSessionPages,proposalFitsReceiptFloor,runPricingCycle,loadOriginalCroHandoffIntake);
 const response=await handler(new Request('https://example.invalid/mock',{method:'POST'}));return {status:response.status,body:await response.json(),calls,providerContext,intakeReads,proofDetail};
}
test('actual scheduled handler stops before model secret/provider for inadequate consented volume',async()=>{
 const r=await runWorker();assert.equal(r.body.cycle_status,'INSUFFICIENT_CONSENTED_PAGE_TRAFFIC');assert.equal(r.body.paid_proposal_called,false);assert.equal(r.body.improvement_verified,false);
 assert.deepEqual(r.calls,[['bg_experimentcyclus_poort','beoordelen'],['bg_experimentcyclus_poort','data'],['bg_experimentcyclus_poort','eligible_pages'],['bg_bewijs','bg-experimentcyclus']]);
});
test('unavailable new projection fails closed and never invokes provider',async()=>{
 const r=await runWorker({errorReceipt:true});assert.equal(r.status,500);assert.equal(r.body.error,'EXPERIMENT_CYCLE_SOURCE_FAILURE');assert.ok(!r.calls.some(c=>c[0]==='OFFLINE_PROVIDER_STUB'));
});
test('existing active or pending experiment still prevents extra proposals',async()=>{
 const r=await runWorker({lopend:[{id:'bgx-existing',status:'PLANNED',onderdeel:'site',voorgesteld_door:'bg-experimentcyclus'}]});assert.equal(r.body.reason_code,'EXPERIMENT_EXECUTION_UNVERIFIED');assert.ok(!r.calls.some(c=>c[1]==='eligible_pages'));
});
test('eligible synthetic page produces a proposal only; context scoped to original page',async()=>{
 const r=await runWorker({receipt:proof(140,[row('/prijzen',140)],Date.now())});assert.equal(r.body.cycle_status,'PROPOSED_NOT_DEPLOYED');assert.equal(r.body.improvement_verified,false);assert.equal(r.body.voorstel.id,'SYNTHETIC-PLAN');
 assert.deepEqual(r.providerContext.paginas.map(p=>p.pad),['/prijzen']);assert.deepEqual(r.providerContext.knoppen.map(p=>p.pad),['/prijzen']);assert.deepEqual(r.providerContext.formulieren.map(p=>p.pad),['/prijzen']);
});
test('synthetic model proposal that exceeds plausible planning floor is not inserted',async()=>{
 const r=await runWorker({receipt:proof(140,[row('/prijzen',140)],Date.now()),proposal:{...validProposal,min_steekproef:100}});
 assert.equal(r.body.reason_code,'PROPOSED_SAMPLE_EXCEEDS_OBSERVED_RECEIPT_FLOOR');assert.ok(!r.calls.some(c=>c[1]==='voorstellen'));
});

test('controlled proposal stays closed in original server agent without owner receipts',async()=>{
 const {body}=await runWorker({lopend:[{id:'bgx-review',onderdeel:'site',status:'PLANNED',comparison_scope:{evaluation:'controlled_only'}}]});
 assert.equal(body.activation_allowed,false);
 assert.equal(body.controlled_evidence.status,'INSUFFICIENT_EVIDENCE');
});

test('original handoff intake executes the real read-only helper without changing the consent gate',async()=>{
 const r=await runWorker();
 assert.deepEqual(r.intakeReads,[["from","powerhouse_runtime_events"],["select","dedupe_key,subject_key,source,state,updated_at,evidence"],["eq","event_type","original_content_handoff_ack_audit"],["eq","source","powerhouse-content-closed-loop-tick-v1"],["in","state",["observed","error"]],["eq","evidence->>expected_owner","original CRO/Innovation experiment owner"],["eq","evidence->>next_stage","EXPERIMENT_OUTCOME_NOT_PROVEN"],["order","dedupe_key",{ascending:true}],["limit",32]]);
 const intake=r.proofDetail.original_cro_handoff_intake;
 assert.equal(intake.status,'NO_MATCHING_ORIGINAL_HANDOFFS');assert.equal(intake.claims_created,0);assert.equal(intake.outcome_verified,false);assert.equal(intake.learning_verified,false);
 assert.equal(r.body.cycle_status,'INSUFFICIENT_CONSENTED_PAGE_TRAFFIC');assert.ok(!r.calls.some(c=>c[0]==='OFFLINE_PROVIDER_STUB'));
});
test('original intake read failure stays visible without weakening the consent gate',async()=>{
 const r=await runWorker({handoffError:true});
 assert.equal(r.proofDetail.original_cro_handoff_intake.status,'SOURCE_UNAVAILABLE');
 assert.equal(r.proofDetail.original_cro_handoff_intake.outcome_verified,false);
 assert.equal(r.body.cycle_status,'INSUFFICIENT_CONSENTED_PAGE_TRAFFIC');assert.ok(!r.calls.some(c=>c[0]==='OFFLINE_PROVIDER_STUB'));
});
