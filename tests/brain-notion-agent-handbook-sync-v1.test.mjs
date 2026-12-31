import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildHandbookSource, renderSource, OUTPUT_PATH } from '../scripts/brain/generate-notion-agent-handbook-source.mjs';
import { HANDBOOK_SOURCE } from '../supabase/functions/bg-notion-sync/notion-agent-handbook-source.generated.mjs';
import { HANDBOOK_MARKER,buildHandbookProjection,syncAgentHandbook } from '../supabase/functions/bg-notion-sync/notion-agent-handbook-projection.mjs';
const BLOCK='11111111-2222-4333-8444-555555555555';
const PAGE='22222222-3333-4444-8555-666666666666';
const now=Date.parse('2026-12-31T07:40:00Z');
const iso=new Date(now).toISOString();
const metrics=HANDBOOK_SOURCE.roles.map(r=>({agent_id:r.agent_id,primary_metric:r.agent_id+'_metric',direction:'max'}));
const health=HANDBOOK_SOURCE.roles.map(r=>({agent_id:r.agent_id,agent_health:r.agent_id==='customer'?'fout':'ok',last_signal_at:iso}));
const loops=[{loop_key:'original-loop-a',status:'GREEN',checked_at:iso},{loop_key:'original-loop-b',status:'RED',checked_at:iso}];
const runtime={observed_at:iso,total_layers:32,wired_layers:32,required_jobs:18,active_jobs:18,current_runtime_errors:13};
const fixture=()=>({objectives:structuredClone(metrics),health:structuredClone(health),loops:structuredClone(loops),runtime:structuredClone(runtime),now});
const makeBlock=(s=HANDBOOK_MARKER+'\nWAITING_FOR_PROTECTED_DEPLOYMENT',parent=PAGE)=>({object:'block',id:BLOCK,type:'paragraph',parent:{type:'page_id',page_id:parent},paragraph:{rich_text:[{plain_text:s}]}});
function fakeDb(data=fixture()){
 const calls=[];
 const views={
  powerhouse_agent_objective_registry_v1:data.objectives,
  powerhouse_agent_team_health_v1:data.health,
  powerhouse_loop_assurance_state_v1:data.loops,
  powerhouse_one_brain_runtime_health_v1:[data.runtime]
 };
 return {calls,from(relation){assert.ok(Object.hasOwn(views,relation));calls.push(relation);return {select:async()=>({data:views[relation],error:null})};}};
}
function fakeProvider({initial=makeBlock(),dropWrite=false}={}){
 let state=structuredClone(initial);const calls=[];
 return {calls,notion:async(token,path,init={})=>{
    assert.equal(token,'test-token');assert.equal(path,'/blocks/'+BLOCK);
    calls.push(init.method??'GET');
    if(init.method==='PATCH'&&!dropWrite){
       const input=JSON.parse(init.body);state=makeBlock(input.paragraph.rich_text.map(x=>x.text.content).join(''));
       return structuredClone(state);
    }
    return structuredClone(state);
 },get state(){return structuredClone(state);}};
}
test('generated source is byte-exact from the canonical matrix and presentation module',()=>{
 assert.equal(renderSource(buildHandbookSource({sourceCommit:HANDBOOK_SOURCE.source_commit})),readFileSync(new URL('../'+OUTPUT_PATH,import.meta.url),'utf8'));
 for(const source of HANDBOOK_SOURCE.sources){
   assert.match(source.blob_sha,/^[a-f0-9]{40}$/);assert.match(source.sha256,/^[a-f0-9]{64}$/);
   assert.ok(source.url.includes('/blob/'+HANDBOOK_SOURCE.source_commit+'/'));
 }
});
test('all 9 concepts and 13 functional roles project the same source; no false learning or value claim',()=>{
 const p=buildHandbookProjection(fixture());assert.equal(p.agent_count,13);assert.equal(p.concept_count,9);
 assert.match(p.text,/Klantadviseur \(customer\).*Technisch: fout/);
 assert.equal((p.text.match(/NIET BEWEZEN via deze projectie/g)||[]).length,13);
 assert.match(p.text,/1 groen, 0 oranje, 1 rood/);
 assert.match(p.text,/runtimefouten/);
 assert.equal(p.rich_text.map(x=>x.text.content).join(''),p.text);
 assert.ok(p.rich_text.every(x=>x.text.content.length<=1900));
});
test('missing role, extra role and duplicate agent all fail before writing',()=>{
 for(const data of [ {...fixture(),objectives:metrics.slice(1)}, {...fixture(),objectives:[...metrics,{agent_id:'extra',primary_metric:'x',direction:'max'}]}, {...fixture(),health:[...health,health[0]]} ]) assert.throws(()=>buildHandbookProjection(data),/HANDBOOK_(AGENT_REGISTRY_PARITY_FAILED|SOURCE_DUPLICATE_OR_MISSING_ID)/);
});
test('invalid metric, unknown status, future signals and stale runtime all fail closed',()=>{
 const bad=fixture();bad.objectives[0].direction='random';assert.throws(()=>buildHandbookProjection(bad),/OBJECTIVE_INVALID/);
 const status=fixture();status.health[0].agent_health='fabricated';assert.throws(()=>buildHandbookProjection(status),/AGENT_HEALTH_INVALID/);
 const future=fixture();future.health[0].last_signal_at=new Date(now+3600000).toISOString();assert.throws(()=>buildHandbookProjection(future),/AGENT_SIGNAL_INVALID/);
 const stale=fixture();stale.runtime.observed_at=new Date(now-3600000).toISOString();assert.throws(()=>buildHandbookProjection(stale),/RUNTIME_STALE_OR_INVALID/);
});
test('stale health does not appear green',()=>{
 const data=fixture();data.health[0].last_signal_at=new Date(now-25*3600000).toISOString();assert.match(buildHandbookProjection(data).text,/Financieel adviseur \(cfo\).*Technisch: ONBEKEND \/ VEROUDERD/);
});
test('only the one named approved-page paragraph can be updated',async()=>{
 for(const initial of [makeBlock(HANDBOOK_MARKER,'99999999-9999-4999-8999-999999999999'),makeBlock('Handmatige notitie'),{...makeBlock(),type:'heading_2'}]){
   const provider=fakeProvider({initial}),db=fakeDb();
   await assert.rejects(syncAgentHandbook(db,'test-token',provider.notion,{blockId:BLOCK,pageId:PAGE,now}),/HANDBOOK_TARGET_/);
   assert.deepEqual(provider.calls,['GET']);assert.equal(db.calls.length,0);
 }
});
test('missing configuration cannot read or update any remote block',async()=>{
 const provider=fakeProvider();
 await assert.rejects(syncAgentHandbook(fakeDb(),'test-token',provider.notion,{now}),/HANDBOOK_TARGET_BLOCK_NOT_CONFIGURED/);
 await assert.rejects(syncAgentHandbook(fakeDb(),'test-token',provider.notion,{blockId:BLOCK,now}),/HANDBOOK_TARGET_PAGE_NOT_CONFIGURED/);
 await assert.rejects(syncAgentHandbook(fakeDb(),'test-token',provider.notion,{blockId:BLOCK,pageId:BLOCK,now}),/HANDBOOK_TARGET_PAGE_NOT_CONFIGURED/);
 assert.deepEqual(provider.calls,[]);
});
test('successful sync requires independent GET after the exact PATCH, and is idempotent for the same input',async()=>{
 const provider=fakeProvider(),db=fakeDb();
 const a=await syncAgentHandbook(db,'test-token',provider.notion,{blockId:BLOCK,pageId:PAGE,now});
 assert.equal(a.updated,true);assert.equal(a.exact_provider_readback,true);assert.equal(a.independent_agent_learning_proven,false);
 assert.deepEqual(provider.calls,['GET','PATCH','GET']);assert.equal(db.calls.length,4);
 const b=await syncAgentHandbook(db,'test-token',provider.notion,{blockId:BLOCK,pageId:PAGE,now});
 assert.equal(b.updated,false);assert.deepEqual(provider.calls,['GET','PATCH','GET','GET','GET']);
});
test('mutator ACK without changed provider content is not success',async()=>{
 const provider=fakeProvider({dropWrite:true});
 await assert.rejects(syncAgentHandbook(fakeDb(),'test-token',provider.notion,{blockId:BLOCK,pageId:PAGE,now}),/HANDBOOK_EXACT_READBACK_MISMATCH/);
 assert.deepEqual(provider.calls,['GET','PATCH','GET']);
});
test('older snapshot cannot overwrite an existing newer source observation',async()=>{
 const provider=fakeProvider({initial:makeBlock(HANDBOOK_MARKER+'\nBronobservatie UTC: '+new Date(now+30000).toISOString())});
 await assert.rejects(syncAgentHandbook(fakeDb(),'test-token',provider.notion,{blockId:BLOCK,pageId:PAGE,now}),/HANDBOOK_STALE_WRITE_REJECTED/);
 assert.deepEqual(provider.calls,['GET']);
});
test('database read failure cannot create a misleading Notion update',async()=>{
 const provider=fakeProvider();const db={from:()=>({select:async()=>({data:null,error:{message:'unavailable'}})})};
 await assert.rejects(syncAgentHandbook(db,'test-token',provider.notion,{blockId:BLOCK,pageId:PAGE,now}),/HANDBOOK_SOURCE_READ_FAILED/);
 assert.deepEqual(provider.calls,['GET']);
});
test('existing sync invokes the one projection and logs separately; no new scheduler, no contact/send change',()=>{
 const s=readFileSync(new URL('../supabase/functions/bg-notion-sync/index.ts',import.meta.url),'utf8');
 assert.equal((s.match(/Deno\.serve\(/g)||[]).length,1);
 assert.equal((s.match(/await syncAgentHandbook\(/g)||[]).length,1);
 assert.match(s,/wat: 'agent-handbook-projection'/);
 assert.match(s,/NOTION_AGENT_HANDBOOK_PAGE_ID/);
 assert.match(s,/NOTION_AGENT_HANDBOOK_BLOCK_ID/);
 assert.match(s,/handbook_sync_complete: handbook\.ok === true/);
 assert.match(s,/await bewijs\(handbook\.ok === true, res/);
 assert.match(s,/await syncDagplan\(db, token\)/);assert.match(s,/await syncMedia\(db, token\)/);assert.match(s,/await pullNotionContacts\(db, token, notion\)/);
});
