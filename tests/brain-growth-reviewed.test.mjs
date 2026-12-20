import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nullableRank,planSerpPilot} from '../supabase/functions/powerhouse-dataforseo-intelligence/serp.mjs';
import {observeAdvicePlacement} from '../tools/growth-intelligence/cro-experiment-cycle.mjs';
test('rank unavailable is never position zero',()=>{
 for(const x of [null,undefined,'',0,NaN,-1,1.5])assert.equal(nullableRank(x),null);
 assert.equal(nullableRank(4),4);
});
test('bounded offline tiers and no duplicate or attempted tasks',()=>{
 const rows=Array.from({length:25},(_,i)=>({keyword:'k'+i,attempted:false,position:[1,14,39][i%3]}));
 rows.push({...rows[0],keyword:' K0 '});
 const plan=planSerpPilot(rows,{10:50000,30:50000,100:50000});
 assert.equal(plan.tasks.length,20);
 assert.deepEqual(plan.tasks.slice(0,3).map(t=>t.depth),[10,30,100]);
 assert.equal(plan.totalMicros,1000000);
 assert.equal(plan.spendAuthorized,false);
 assert.equal(planSerpPilot([rows[0],rows.at(-1),{...rows[1],attempted:true}],{10:1,30:1}).tasks.length,1);
 assert.equal(planSerpPilot(rows,{10:1000001}).tasks.length,0);
});
test('Twinfield canonical and bilingual webshop section',()=>{
 const html=readFileSync('twinfield-koppeling.html','utf8');
 assert.equal(html.match(/id="webshop-crm"/g).length,1);
 assert.ok(html.includes('rel="canonical" href="https://www.bedrijfsgeheugen.nl/twinfield-koppeling"'));
 const cache=JSON.parse(readFileSync('config/bg-static-i18n-en.d/2026-12-19-twinfield-webshop-intent-review.json'));
 for(const [nl,en] of Object.entries(cache))assert.ok(html.includes(nl)&&en.length>10);
});
const ctx={tenantId:'tenant',experimentId:'exp',subjectId:'subject',deployId:'deploy',page:'/prijzen',eligible:true,human:true,consent:true,productionVerified:true,adminActivated:true,rollback:false,activeExperimentCount:1};
function fixture(arm){
 const calls=[];
 return {calls,stillEligible:()=>true,visibleAdviceLink:()=>true,heroHasAnchors:()=>true,
 readAssignment:key=>{calls.push('read');return {...key,arm,assignmentId:'assignment',persisted:true,readbackVerified:true}},
 ensureHeroAdvice:()=>calls.push('show'),removeHeroAdvice:()=>calls.push('remove'),
 visibleInViewport:()=>true,recordExposureOnce:e=>{calls.push('record');return {...e,exposureId:'receipt',persisted:true}}};
}
test('consent, authority, bot and rollback gates precede assignment',async()=>{
 for(const delta of [{consent:false},{human:false},{productionVerified:false},{adminActivated:false},{rollback:true},{activeExperimentCount:2}]){
 const s=fixture('treatment');await observeAdvicePlacement({...ctx,...delta},s);assert.deepEqual(s.calls,[]);
 }
});
test('assignment before visible exposure, unchanged holdout',async()=>{
 for(const arm of ['holdout','treatment']){
 const s=fixture(arm);assert.equal((await observeAdvicePlacement(ctx,s)).exposureVerified,true);
 assert.deepEqual(s.calls,arm==='holdout'?['read','record']:['read','show','record']);
 }
});
test('hidden CTA and receipt failure remove treatment',async()=>{
 const s=fixture('treatment');s.visibleInViewport=()=>false;
 assert.equal((await observeAdvicePlacement(ctx,s)).exposureVerified,false);
 assert.deepEqual(s.calls,['read','show','remove']);
 s.visibleInViewport=()=>true;s.recordExposureOnce=()=>{throw Error('timeout')};
 await assert.rejects(observeAdvicePlacement(ctx,s),/timeout/);assert.equal(s.calls.at(-1),'remove');
});
test('new proposals lock the existing slot and never label historical data as randomized',()=>{
 const sql=readFileSync('supabase/migrations/20261220110000_cro_consent_receipt_proposal_floor_v1.sql','utf8');
 assert.match(sql,/pg_advisory_xact_lock[\s\S]*CRO_SLOT_BUSY[\s\S]*CRO_RECEIPT_FLOOR_UNPROVEN[\s\S]*insert into public.social_experiments/);
 assert.match(sql,/prospective_sticky_holdout_v1/);
 assert.doesNotMatch(sql,/zelfde pagina vóór vs tijdens/);
});
