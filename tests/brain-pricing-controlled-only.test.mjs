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
const sql=read('supabase/migrations/20261219180000_cro_consent_receipt_proposal_floor_v1.sql');
const upgrade=read('supabase/migrations/20261220091500_cro_controlled_proposal_guard.sql');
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
