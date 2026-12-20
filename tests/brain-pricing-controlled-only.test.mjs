import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,copyFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {mountPricingAdvice,pricingConsent,adviceTarget} from '../assets/pricing-advice.mjs';
import {evaluateExperiment} from '../tools/growth-intelligence/decision-core.mjs';
import {heartbeatGrowthTick} from '../tools/growth-intelligence/heartbeat-adapter.mjs';
import {CRO_EXPERIMENT_CONTRACT,designCroExperiment,evaluateCroExperiment,projectCroLearning,summarizeAdviceCohort} from '../tools/growth-intelligence/cro-experiment-cycle.mjs';

const read=p=>readFileSync(p,'utf8');
const sql=read('supabase/migrations/20261220110000_cro_consent_receipt_proposal_floor_v1.sql');
const upgrade=read('supabase/migrations/20261220110200_cro_controlled_proposal_guard.sql');
const guard=upgrade.replace(/^--.*$/gm,'');
test('b04f880f0 remains immutable and only the later transaction installs the guard',()=>{
  assert.equal(createHash('sha256').update(sql).digest('hex'),'e75a161272d51c3fef819ac094b3053599c1ab337beb3eb0ca2e0095bcbd5a78');
  assert.doesNotMatch(sql,/cro_controlled_proposal_only|bg_keep_controlled_scope/);
  assert.match(upgrade,/^BEGIN;[\s\S]*CREATE TRIGGER bg_keep_controlled_scope[\s\S]*COMMIT;\s*$/);
  assert.doesNotMatch(upgrade,/bg_experimentcyclus_poort|CREATE OR REPLACE|NOT VALID/);
});
test('controlled register constraint excludes legacy activation, advice, winners and learning',()=>{
  assert.match(guard,/CHECK \(comparison_scope->>'evaluation' IS DISTINCT FROM 'controlled_only'/);
  assert.match(guard,/status IN \('PLANNED','INSUFFICIENT_EVIDENCE','ROLLED_BACK'\)/);
  assert.match(guard,/basislijn IS NULL AND resultaat IS NULL AND advies IS NULL AND learning_id IS NULL/);
  assert.match(guard,/NEW.comparison_scope IS DISTINCT FROM OLD.comparison_scope/);
  assert.doesNotMatch(guard,/\bACTIVE\b|\bCOMPLETE\b|SECURITY DEFINER|NOT VALID/);
});

// Invoke with a fresh in-memory PGlite instance only. The fixture mimics the
// observed ACTIVE selector, not production credentials or real events.
export async function replayControlledGuard(db){
  await db.exec(`CREATE SCHEMA intern; CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE public.social_experiments(tenant_id text,experiment_id text primary key,
      status text not null,comparison_scope jsonb not null,basislijn jsonb,resultaat jsonb,
      advies text,besluit text,learning_id text,meetpunt text,onderdeel text);
    CREATE TABLE public.revenue_learnings(learning_id text);
    INSERT INTO public.social_experiments(tenant_id,experiment_id,status,comparison_scope,meetpunt,onderdeel)
    VALUES ('test','new','PLANNED','{"evaluation":"controlled_only"}','gesprek','site'),
           ('test','old','ACTIVE','{}','gesprek','site');`);
  // Rebuild the previous RPC from its historical definition and the relevant
  // December patch. Run the entire old migration including its source hash gate.
  await db.exec(read('supabase/migrations/20261103143000_bg_experimentcyclus_regex_started_at_contract_v1.sql'));
  const patch=read('supabase/migrations/20261216130000_agents_do_work_v1.sql');
  const start=patch.indexOf("select pg_get_functiondef('public.bg_experimentcyclus_poort'");
  assert.ok(start>=0);
  await db.exec('DO $$ DECLARE d text; BEGIN '+patch.slice(start,patch.indexOf('-- 5. Measurement:',start))+' END $$;');
  await db.exec(sql);
  const catalog=async()=> (await db.query(`SELECT
    EXISTS(SELECT FROM pg_catalog.pg_constraint WHERE conrelid='public.social_experiments'::regclass
      AND conname='cro_controlled_proposal_only' AND convalidated) AS validated,
    EXISTS(SELECT FROM pg_catalog.pg_trigger WHERE tgrelid='public.social_experiments'::regclass
      AND tgname='bg_keep_controlled_scope' AND tgenabled='O') AS enabled`)).rows[0];
  const rpc=async()=> (await db.query("SELECT pg_get_functiondef('public.bg_experimentcyclus_poort(text,jsonb)'::regprocedure) AS body")).rows[0].body;
  const previous=await rpc();
  assert.deepEqual(await catalog(),{validated:false,enabled:false});
  // A legacy conflict must abort without rewriting the existing row.
  await db.exec("UPDATE public.social_experiments SET status='ACTIVE' WHERE experiment_id='new'");
  await assert.rejects(db.exec(upgrade),/cro_controlled_proposal_only/);
  await db.exec('ROLLBACK');
  assert.deepEqual(await catalog(),{validated:false,enabled:false});
  assert.equal((await db.query("SELECT status FROM public.social_experiments WHERE experiment_id='new'")).rows[0].status,'ACTIVE');
  await db.exec("UPDATE public.social_experiments SET status='PLANNED' WHERE experiment_id='new'");
  await db.exec(upgrade);
  assert.deepEqual(await catalog(),{validated:true,enabled:true});
  assert.equal(await rpc(),previous);
  for(const set of ["status='ACTIVE'","status='COMPLETE',besluit='behouden'",
    "status='ACTIVE',comparison_scope='{}'","advies='behouden'","basislijn='{}'",
    "resultaat='{}'","learning_id='experiment:new'","besluit='verkennend_positief'"]){
    await assert.rejects(db.exec("UPDATE public.social_experiments SET "+set+" WHERE experiment_id='new'"),
      /cro_controlled_proposal_only|CRO_CONTROLLED_SCOPE_IMMUTABLE/);
  }
  await db.exec(`UPDATE public.social_experiments SET basislijn='{}',resultaat='{"tijdens":{}}',advies='behouden'
    WHERE status='ACTIVE' AND meetpunt IS NOT NULL AND onderdeel IS NOT NULL;
    WITH winners AS (
      UPDATE public.social_experiments SET status='COMPLETE',learning_id='experiment:'||experiment_id
      WHERE status='ACTIVE' AND advies='behouden' RETURNING learning_id
    ) INSERT INTO public.revenue_learnings SELECT learning_id FROM winners;`);
  assert.deepEqual((await db.query('SELECT * FROM public.revenue_learnings')).rows,[{learning_id:'experiment:old'}]);
  assert.deepEqual((await db.query("SELECT status,advies,learning_id FROM public.social_experiments WHERE experiment_id='new'")).rows,
    [{status:'PLANNED',advies:null,learning_id:null}]);
  await db.exec("UPDATE public.social_experiments SET status='INSUFFICIENT_EVIDENCE' WHERE experiment_id='new'");
}

test('strong pre/post effect cannot win or enter Heartbeat learning under controlled_only',()=>{
  const legacy={id:'old',primaryMetric:'qualified_leads',preRegistered:true,sampleSize:1000,minimumSampleSize:50,effect:0.6,pValue:0.001};
  const comparison_scope={evaluation:'controlled_only'};
  const row={...legacy,id:'new',comparison_scope};
  assert.equal(evaluateExperiment(legacy).status,'WIN');
  assert.equal(evaluateExperiment(row).status,'BLOCKED');
  const design=designCroExperiment(row);
  assert.equal(design.state,'DESIGN_BLOCKED');
  assert.equal(evaluateCroExperiment(design).releaseAllowed,false);
  assert.throws(()=>projectCroLearning(design,{experimentId:'new',status:'WIN'}),/CONTROLLED_LEARNING/);
  const tick=heartbeatGrowthTick({experiments:[legacy,row,{...row,croDesign:{id:'new',contract:CRO_EXPERIMENT_CONTRACT}}]});
  assert.deepEqual(tick.experiments.map(x=>x.status),['WIN','BLOCKED','BLOCKED']);
  assert.deepEqual(tick.croLearningProposals,[]);
});

test('the real pricing build replaces source tabs and attaches the disabled entry only once in NL',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'pricing-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  mkdirSync(join(dir,'config'));mkdirSync(join(dir,'en'));
  for(const p of ['prijzen.html','config/commercial-offers-v1.json'])copyFileSync(p,join(dir,p));
  copyFileSync('prijzen.html',join(dir,'en/prijzen.html'));
  assert.match(read('prijzen.html'),/data-tab="consulting"/);
  for(let n=0;n<2;n++)execFileSync(process.execPath,[resolve('tools/site-shell/apply-commercial-pricing-v1.mjs')],{cwd:dir});
  const html=read(join(dir,'prijzen.html'));
  assert.match(html,/href="#saas".*href="#expertise"/);
  assert.ok(html.includes('data-bg-conversion="adviesgesprek"')&&html.includes(adviceTarget));
  assert.equal(html.split('/assets/pricing-advice.mjs').length,2);
  assert.doesNotMatch(read(join(dir,'en/prijzen.html')),/pricing-advice\.mjs/);
  assert.equal((await mountPricingAdvice(null,null)).reason,'DISABLED');
});
test('consent is explicit and privacy signals override it',()=>{
  const w={location:{pathname:'/prijzen'},localStorage:{getItem:k=>k==='bg_consent'?'granted':null},navigator:{}};
  assert.ok(pricingConsent(w));
  for(const navigator of [{webdriver:true},{globalPrivacyControl:true},{doNotTrack:'1'},{msDoNotTrack:'1'}])
    assert.equal(pricingConsent({...w,navigator}),false);
  assert.equal(pricingConsent({...w,localStorage:{getItem(){throw Error()}}}),false);
  assert.equal(pricingConsent({...w,location:{pathname:'/en/prijzen'}}),false);
});

const scope={tenantId:'bedrijfsgeheugen',experimentId:'exp',policyId:'policy',deployId:'deploy',page:'/prijzen'};
const day=86400000;
const policy={...scope,primaryMetric:'advice_click_per_assigned',completeReadback:true,
  enrollmentStart:day,enrollmentEnd:2*day,horizonMs:day,minimumPerArm:50};
function cohort(){
  return Array.from({length:100},(_,i)=>{
    const identity={...scope,arm:i<50?'holdout':'treatment',subjectId:'sub-'+i,assignmentId:'row-'+i};
    const exposure={...identity,exposureId:'exp-'+i,at:day+2,readbackVerified:true};
    const click={...identity,kind:'adviceClicks',trustedClick:true,at:day+3,readbackVerified:true,
      exposureId:exposure.exposureId,receiptId:'click-'+i,target:adviceTarget};
    return {...identity,consented:true,human:true,eligible:true,assignedAt:day+1,horizonEnd:2*day+1,
      assignmentReadbackVerified:true,outcomeReadbackVerified:true,exposure:i%2?exposure:null,outcomes:i===51?[click]:[]};
  });
}
test('distinct assigned denominator, separate verified business events, no automatic learning',()=>{
  const rows=cohort(),list=rows[51].outcomes;
  list.push({...list[0],receiptId:'second-click'},{...list[0],kind:'bookings',providerConfirmed:true,providerReceiptId:'calendar-1',receiptId:'booking-1'});
  const result=summarizeAdviceCohort(policy,rows,3*day);
  assert.equal(result.status,'DESCRIPTIVE_ONLY');
  assert.equal(result.arms.treatment.exposed,25);
  assert.equal(result.arms.treatment.clickRate,1/50);
  assert.equal(result.arms.treatment.bookings,1);
  assert.equal(result.arms.treatment.paidOrders,0);
  assert.equal(result.promotionAllowed,false);
});
test('reject immature, duplicate, crossed, unconsented, unverified and incorrectly attributed outcomes',()=>{
  for(const mutate of [r=>r.pop(),r=>r.push(r[0]),r=>r[51].exposure.arm='holdout',
    r=>r[51].consented=false,r=>r[51].outcomes[0].at=day,r=>r[51].outcomes[0].target='/other',
    r=>r[51].outcomes[0].kind='paidOrders',r=>r[51].exposure=null,r=>r[51].outcomeReadbackVerified=false,
    r=>r[51].outcomes[0].tenantId='other',r=>r[51].outcomes[0].exposureId='wrong']){
    const rows=cohort();mutate(rows);
    assert.equal(summarizeAdviceCohort(policy,rows,3*day).status,'INSUFFICIENT_EVIDENCE');
  }
  assert.equal(summarizeAdviceCohort(policy,cohort(),2*day).status,'INSUFFICIENT_EVIDENCE');
});

function fixture(arm='holdout'){
  const calls=[];
  let run,notify;
  const w={document:{visibilityState:'visible',addEventListener(){},elementFromPoint:()=>true},
    location:{pathname:'/prijzen'},localStorage:{getItem:()=> 'granted'},navigator:{},innerWidth:390,innerHeight:840,
    getComputedStyle:()=>({display:'block',visibility:'visible',opacity:1}),
    addEventListener(){},setInterval(){},clearInterval(){},requestAnimationFrame:f=>{run=f;return 1},cancelAnimationFrame(){}};
  function link(href){
    return {href,dataset:{},isConnected:true,closest:()=>null,getAttribute(k){return this[k]},
      getBoundingClientRect:()=>({width:100,height:32,top:50,left:20}),contains:()=>true};
  }
  const control=link(adviceTarget);
  control.dataset.bgConversion='adviesgesprek';
  const choices={isConnected:true,querySelectorAll:()=>choices.extra?[choices.extra]:[],
    querySelector:s=>s.includes('#')?{...link(s.includes('saas')?'#saas':'#expertise'),parentNode:choices}:null,
    append(node){node.parentNode=this;this.extra=node;calls.push('render')}};
  const root={querySelector:s=>s.includes('tab')?null:s.includes('choice')?choices:true,querySelectorAll:()=>[control]};
  w.document.querySelector=()=>root;
  w.document.createElement=()=>({...link(''),remove(){choices.extra=null;calls.push('remove')}});
  const ctx={...scope,subjectId:'sub',human:true,eligible:true,consent:true,activeExperimentCount:1,
    productionVerified:true,adminActivated:true,rollback:false,activeUntil:Date.now()+10000};
  const owner={current:()=>ctx,subscribe:f=>{notify=f;return ()=>{}},
    readAssignment:key=>{calls.push('read');return {...key,assignmentId:'row',persisted:true,
      readbackVerified:true,assignedAt:Date.now()-1,horizonEnd:Date.now()+10000,arm}},
    recordExposureOnce:e=>{calls.push(e.arm);return {...e,persisted:true,exposureId:'exp',exposedAt:Date.now()}},
    recordAdviceClickOnce:()=>{}};
  return {w,owner,ctx,calls,control,run:()=>run(),notify:()=>notify()};
}
test('both arms require one confirmed sticky assignment, shared visible hero and exact exposure ACK',async()=>{
  for(const arm of ['holdout','treatment']){
    const f=fixture(arm),h=await mountPricingAdvice(f.w,f.owner);
    assert.deepEqual(f.calls,arm==='holdout'?['read']:['read','render']);
    assert.equal((await mountPricingAdvice(f.w,f.owner)).reason,'ALREADY_MOUNTED');
    f.w.document.visibilityState='hidden';await f.run();
    assert.equal(h.exposureVerified,false);
    f.w.document.visibilityState='visible';await f.run();await f.run();
    assert.equal(h.exposureVerified,true);
    assert.equal(f.calls.filter(v=>v===arm).length,1);
    f.ctx.consent=false;f.notify();
    assert.equal(h.exposureVerified,false);
    assert.equal(f.calls.includes('remove'),arm==='treatment');
    f.ctx.consent=true;
    f.owner.readAssignment=fixture(arm==='holdout'?'treatment':'holdout').owner.readAssignment;
    assert.equal((await mountPricingAdvice(f.w,f.owner)).reason,'ASSIGNMENT_DRIFT');
  }
});
test('wrong DOM, privacy, rollback, lost receipts and missing policy fail closed',async()=>{
  for(const change of [f=>f.ctx.adminActivated=false,f=>f.ctx.productionVerified=false,f=>f.ctx.human=false,
    f=>f.ctx.rollback=true,f=>f.control.href='/wrong',f=>f.w.navigator.globalPrivacyControl=true,
    f=>f.w.document.querySelector=()=>null,f=>f.ctx.activeExperimentCount=2]){
    const f=fixture('treatment');change(f);
    assert.equal((await mountPricingAdvice(f.w,f.owner)).exposureVerified,false);
    assert.deepEqual(f.calls,[]);
  }
  for(const action of ['revoke','timeout','mismatch']){
    const f=fixture('treatment');
    f.owner.recordExposureOnce=async e=>{
      if(action==='timeout')throw Error('timeout');
      if(action==='revoke'){f.ctx.rollback=true;f.notify()}
      return {...e,persisted:true,arm:'holdout',exposureId:'exp',exposedAt:Date.now()};
    };
    const h=await mountPricingAdvice(f.w,f.owner);await f.run();
    assert.equal(h.exposureVerified,false);assert.equal(f.calls.at(-1),'remove');
  }
});

import {fixedArm,pricingOwner,reviewControlled,controlledAgent} from '../supabase/functions/bg-experimentcyclus/controlled-pricing.mjs';
test('three immutable SQL proposals retain content and order across review renumbering',()=>{
 const {proposals,lock}=JSON.parse(read('brain/learning/2026-12-19-reviewed-writer-growth.json')).evidence.review_migrations;
 let previous=lock;
 assert.equal(proposals.length,3);
 for(const {filename,sha256} of proposals){
   assert.ok(filename.slice(0,14)>previous);
   previous=filename.slice(0,14);
   assert.equal(createHash('sha256').update(readFileSync('supabase/migrations/'+filename)).digest('hex'),sha256);
 }
});
const plan={...policy,allocationTreatment:.5,preregistered:true,requiredPerArm:50,
 evaluation:'controlled_only',productionVerified:true,consentReconciled:true,registryCount:100};
test('original server RPC binds sticky 50/50 assignment, consent and exposure before click',async()=>{
 assert.equal(controlledAgent({}).pricing,null);
 const key={...scope,subjectId:'server-subject'};
 const c={...key,consent:false,consentId:'consent-1',policy:plan,adminActivated:true,rollback:false,
   productionVerified:true,eligible:true,human:true,activeExperimentCount:1,activeUntil:3*day};
 let row,calls=0;
 const receipts=new Map();
 const authority={current:async()=>({...c}),readExposure:async()=>receipts.get('exposure:row-1'),
   recordOnce:async(kind,event,id)=>{
     if(!receipts.has(id))receipts.set(id,{...event,persisted:true,readbackVerified:true,
       exposureId:'exp-1',exposedAt:day+2,receiptId:'click-1',trustedClick:true});
     return receipts.get(id);
   }};
 const db={rpc:async(name,p)=>{
   calls++;
   assert.equal(name,'powerhouse_assign_experiment_v1');
   row??={experiment_key:p.p_experiment_key,subject_key:p.p_subject_key,assignment_id:'row-1',
    state:'assigned',assignment_arm:p.p_assignment_arm,model_version:p.p_model_version,
    assigned_at:new Date(day+2).toISOString(),measurement_horizon_end:p.p_measurement_horizon_end,
    eligibility_snapshot:p.p_eligibility_snapshot};
   return {data:row};
 },from(name){assert.equal(name,'powerhouse_experiment_assignments');return this},
 select(){return this},eq(){return this},single:async()=>({data:row})};
 const bridge=pricingOwner(db,authority,()=>day+2);
 await assert.rejects(bridge.enroll(key));
 c.consent=true;
 await assert.rejects(bridge.readAssignment(key));
 assert.equal(calls,0);
 const a=await bridge.enroll(key);
 assert.deepEqual(await bridge.readAssignment(key),a);
 assert.equal(a.arm,await fixedArm(key.experimentId,key.subjectId));
 const event={...key,assignmentId:a.assignmentId,arm:a.arm,target:adviceTarget};
 const click={...event,exposureId:'exp-1'};
 await assert.rejects(bridge.recordAdviceClickOnce(click));
 await bridge.recordExposureOnce(event);
 await bridge.recordExposureOnce(event);
 await bridge.recordAdviceClickOnce(click);
 assert.equal(receipts.size,2);
 assert.equal(calls,1);
 for(const drift of [{rollback:true},{consent:false},{consentId:'new'},{adminActivated:false},
   {productionVerified:false},{activeExperimentCount:2},{policy:{...plan,allocationTreatment:.8}}]){
   const before={...c};Object.assign(c,drift);
   await assert.rejects(bridge.recordExposureOnce(event));
   Object.assign(c,before);
 }
 row.assignment_arm=a.arm==='holdout'?'treatment':'holdout';
 await assert.rejects(bridge.readAssignment(key));
});
test('only mature, reconciled, balanced outcomes with verified ACK and later use show reuse',async()=>{
 const rows=cohort();
 let n=0;
 for(const r of rows){
   do{r.subjectId='visitor-'+n++}while(await fixedArm(scope.experimentId,r.subjectId)!==r.arm);
   r.consentCurrent=true;
   if(r.exposure)r.exposure.subjectId=r.subjectId;
   r.outcomes=[{...scope,assignmentId:r.assignmentId,subjectId:r.subjectId,arm:r.arm,at:day+4,
     receiptId:'receipt-'+n,providerReceiptId:'order-'+n,kind:'paidOrders',providerConfirmed:true,readbackVerified:true}];
 }
 const base={...scope,consumer:'original-growth-cro-agent',readbackVerified:true};
 const owner={readCohort:async()=>({rows,policy:plan,runId:'first'}),
   readConsumerReceipt:async fingerprint=>({...base,runId:'first',nextRunId:'second',acknowledged:true,fingerprint}),
   readNextRun:async()=>null};
 const run=()=>reviewControlled(scope.experimentId,owner,3*day);
 const first=await run();
 assert.equal(first.status,'DESCRIPTIVE_REVIEW_ONLY');
 owner.readNextRun=async()=>({...base,runId:'second',previousRunId:'first',usedFingerprint:first.fingerprint});
 assert.equal((await run()).reuseVerified,true);
 rows[0].consentCurrent=false;
 assert.equal((await run()).status,'INSUFFICIENT_EVIDENCE');
 rows[0].consentCurrent=true;
 rows[0].outcomes[0].providerConfirmed=false;
 assert.equal((await run()).status,'INSUFFICIENT_EVIDENCE');
});

import {stripTypeScriptTypes} from 'node:module';
import {isScannerClickBurst} from '../supabase/functions/_shared/scanner-click-burst.mjs';
import {connectPricing} from '../assets/pricing-advice.mjs';
import {pricingIngress,runPricingCycle} from '../supabase/functions/bg-experimentcyclus/controlled-pricing.mjs';
test('disabled or unconsented runtime makes no calls, public operations cannot submit outcomes or ACK',async()=>{
 const {w}=fixture();
 w.fetch=()=>assert.fail();
 await connectPricing(w,'',{});
 w.navigator.globalPrivacyControl=true;
 await connectPricing(w,'deploy',{page:crypto.randomUUID(),session:crypto.randomUUID()});
 for(const action of ['consume','ack','cohort','booking','context'])
   await assert.rejects(pricingIngress({},'policy',{action}));
});

// Invoke with a fresh isolated PostgreSQL-compatible PGlite instance, like replayControlledGuard.
export async function replayPricingRuntime(pg){
 const query=async(q,args=[])=>(await pg.query(q,args)).rows;
 const original=read('supabase/migrations/20260915165700_powerhouse_market_truth_learning_v1.sql');
 await pg.exec(`
 CREATE SCHEMA intern; CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE TABLE public.powerhouse_sales_actions(action_id uuid primary key);
 CREATE TABLE public.social_experiments(experiment_id text,tenant_id text,pagina text,voorgesteld_door text,comparison_scope jsonb,status text,onderdeel text);
 CREATE TABLE public.bg_interacties(event_uid text,sessie text,pad text,gebied text,gebeurtenis text,toestemming boolean,is_robot boolean,ontvangen_op timestamptz);
 CREATE TABLE public.growth_outcomes(outcome_id text,attribution_root_key text,stage text,source text,canonical text,occurred_at timestamptz);
 CREATE TABLE public.bg_uitkomst_bronnen_gezien(outcome_id text,bron text,bron_id text);
 INSERT INTO public.social_experiments VALUES('exp','bedrijfsgeheugen','/prijzen','bg-experimentcyclus','{"evaluation":"controlled_only"}','PLANNED','site');
 `+original.slice(0,original.indexOf('create index'))+
 original.slice(original.indexOf('create or replace function public.powerhouse_assign_experiment_v1'),original.indexOf('create or replace function public.powerhouse_link_experiment_action_v1')));
 await pg.exec(read('supabase/migrations/20261220120000_controlled_pricing_runtime.sql'));
 const db={rpc:async(name,p)=>{
   assert.equal(name,'bg_pricing_runtime_v1');
   const [r]=await query('select public.bg_pricing_runtime_v1($1,$2,$3) as data',[p.p_policy,p.p_action,p.p_input]);
   return r;
 }};
 let handler;
 const env={BG_PRICING_POLICY:'policy'};
 const edge=stripTypeScriptTypes(read('supabase/functions/bg-interactie/index.ts')).replace(/^import .*?;\s*$/gm,'');
 new Function('Deno','createClient','isScannerClickBurst','pricingIngress',edge)(
   {env:{get:k=>env[k]},serve:f=>{handler=f}},()=>db,isScannerClickBurst,pricingIngress);
 const post=(url,opts,origin='https://www.bedrijfsgeheugen.nl')=>handler(new Request(url,{...opts,
   headers:{origin,'user-agent':'Mozilla/5.0','content-type':'text/plain'}}));
 const opts={method:'POST',body:JSON.stringify({pricing:'controlled-v1',action:'open'})};
 assert.equal((await post('https://example.invalid',opts)).status,403);
 env.BG_PRICING_RUNTIME='enabled';
 assert.equal((await post('https://example.invalid',opts,'https://evil.invalid')).status,403);
 const start=Date.now()-60000;
 const spec={evaluation:'controlled_only',minimumPerArm:50,requiredPerArm:50,preregistered:true,
   primaryMetric:'advice_click_per_assigned',allocationTreatment:.5,enrollmentStart:start,enrollmentEnd:start+3600000,horizonMs:day};
 const first={session:crypto.randomUUID(),page:crypto.randomUUID(),deploy:'deploy',consent:true,action:'open'};
 const ingress=body=>pricingIngress(db,'policy',body);
 await assert.rejects(ingress(first));
 await query("insert into intern.pricing_authority values('policy','exp','deploy',$1,'approval','production',now()-interval '1 hour',now()+interval '10 days')",[spec]);
 await assert.rejects(ingress(first));
 let n=0;
 for(let i=0;i<100;i++){
   const input=i?{...first,session:crypto.randomUUID(),page:crypto.randomUUID()}:first;
   const arm=i%2?'treatment':'holdout';
   let subject;
   do{subject='sub-'+n++}while(await fixedArm('exp',subject)!==arm);
   await query("insert into intern.pricing_consent values('policy',$1,$2,$3,now()-interval '1 minute',now()+interval '9 days')",[subject,'consent-'+i,input.session]);
   await query("insert into public.bg_interacties values($1,$2,'/prijzen','site','pagina',true,false,now())",[input.page,input.session]);
   if(i<2){
     const f=fixture(arm);
     f.w.fetch=post;
     const h=await connectPricing(f.w,'deploy',input);
     await f.run();assert.equal(h?.exposureVerified,true);h.stop();
   }
   const a=await ingress(input);
   assert.equal(a.arm,arm);
   if(i<2){
     const event={...input,assignmentId:a.assignmentId,action:'exposure'};
     const e=await ingress(event);
     assert.equal((await ingress(event)).exposureId,e.exposureId);
     await assert.rejects(ingress({...event,action:'adviceClicks',exposureId:crypto.randomUUID()}));
     const click={...event,action:'adviceClicks',exposureId:e.exposureId};
     assert.equal((await ingress(click)).receiptId,(await ingress(click)).receiptId);
     await query("insert into public.growth_outcomes values($1,$2,'appointment','calendly','https://www.bedrijfsgeheugen.nl/prijzen',now())",['outcome-'+i,input.session]);
     await query("insert into public.bg_uitkomst_bronnen_gezien values($1,'calendly',$2)",['outcome-'+i,'provider-'+i]);
   }
 }
 await assert.rejects(runPricingCycle(db,'policy'));
 // Advance isolated history two days while preserving all relative windows.
 await query("update intern.pricing_authority set plan=$1,approved_at=approved_at-interval '2 days',complete_through=now()",
   [{...spec,enrollmentStart:start-2*day,enrollmentEnd:spec.enrollmentEnd-2*day}]);
 await pg.exec(`update intern.pricing_consent set verified_at=verified_at-interval '2 days';
 update public.powerhouse_experiment_assignments set assigned_at=assigned_at-interval '2 days',
 measurement_horizon_end=measurement_horizon_end-interval '2 days',
 eligibility_snapshot=jsonb_set(eligibility_snapshot,'{started}',to_jsonb((eligibility_snapshot->>'started')::bigint-172800000));
 update intern.pricing_observation set observed_at=observed_at-interval '2 days';
 update public.growth_outcomes set occurred_at=occurred_at-interval '2 days';`);
 await assert.rejects(runPricingCycle(db,'policy'));
 await pg.exec('update intern.pricing_observation set verified_ref=receipt::text');
 const review=await runPricingCycle(db,'policy');
 assert.equal(review.status,'DESCRIPTIVE_REVIEW_ONLY');
 assert.equal(review.arms.holdout.bookings,1);
 assert.equal(review.arms.treatment.adviceClicks,1);
 assert.equal((await runPricingCycle(db,'policy')).reuseVerified,false);
 await pg.exec("update intern.pricing_consumption set acknowledged_at=now()-interval '1 day'");
 assert.equal((await runPricingCycle(db,'policy')).reuseVerified,true);
 await ingress({...first,action:'withdraw',consent:false});
 await assert.rejects(ingress(first));
 await assert.rejects(runPricingCycle(db,'policy'));
 await pg.exec('update intern.pricing_authority set revoked_at=now()');
 await assert.rejects(ingress(first));
}
