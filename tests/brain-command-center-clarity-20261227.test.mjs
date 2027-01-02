import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectAgentCollaboration,loadAgentCollaboration} from '../brain/observability/agent-collaboration-readback.mjs';
import {summarizeOneLoopAssurance} from '../brain/observability/one-loop-assurance-readback.mjs';
import {projectOriginalGuardDiagnostics} from '../brain/observability/one-loop-guard-diagnostics.mjs';
import {LOOP_LABELS,HANDOFF_CAUSES,OWNER_DECISIONS,explainCause,redKind} from '../portal-v2/modules/command-center-language.js';

const read=path=>readFileSync(path,'utf8');
const at='2026-12-27T17:00:00Z';
const row=(over={})=>({gemeten_op:'2026-12-27T16:23:03Z',gegevens:{producing:['seo>content','seo>content'],
  idle:['revenue>cfo:EMPTY','cro>content:STALE'],stopped:[],...over}});
const project=(rows,observedAt=at)=>projectAgentCollaboration(rows,{observedAt});

test('handoffs are counted from the existing watch, with a cause only where it was measured',()=>{
  const p=project([row()]);
  assert.equal(p.status,'READBACK_COMPLETE');
  assert.deepEqual(p.counts,{total:4,producing:2,idle:2,stopped:0});
  assert.deepEqual(p.idle.map(x=>x.cause),['WAIT_FIRST_CUSTOMER','WAIT_ENOUGH_VISITORS']);
});
test('a known handoff in another state, or an unknown one, keeps an open cause',()=>{
  const p=project([row({idle:['revenue>cfo:STALE','seo>cro:STALE']})]);
  assert.deepEqual(p.idle.map(x=>x.cause),['CAUSE_NOT_ESTABLISHED','CAUSE_NOT_ESTABLISHED']);
});
test('old, missing, empty and malformed measurements fail closed',()=>{
  for(const rows of [null,[],[row(),row()],[{...row(),gemeten_op:'2026-12-27T10:00:00Z'}],[{...row(),gemeten_op:'later'}],
    [row({producing:[],idle:[]})],[row({idle:['<img>:STALE']})],[row({idle:['seo>cro:GREEN']})],[row({stopped:null})]]){
    const p=project(rows);
    assert.equal(p.status,'UNVERIFIED');assert.equal(p.counts,null);assert.deepEqual(p.idle,[]);
  }
});
test('the loader reads one row, never writes and never leaks the key',async()=>{
  const calls=[];
  const ok=await loadAgentCollaboration({baseUrl:'https://x.supabase.co',key:'secret-key',now:()=>at,
    fetchImpl:async(url,options)=>{calls.push([url,options.method]);return {ok:true,json:async()=>[row()]};}});
  assert.equal(ok.status,'READBACK_COMPLETE');
  assert.equal(calls.length,1);assert.equal(calls[0][1],'GET');assert.match(calls[0][0],/limit=1/);
  assert.doesNotMatch(JSON.stringify(ok)+calls[0][0],/secret-key/);
  const failed=await loadAgentCollaboration({baseUrl:'https://x.supabase.co',key:'k',fetchImpl:async()=>({ok:false,status:500})});
  assert.equal(failed.reason,'HANDOFF_WATCH_PROVIDER_500');
});
test('every diagnostic code has plain words and an urgent kind is never hidden',()=>{
  const source=read('brain/observability/one-loop-guard-diagnostics.mjs');
  const codes=[...source.slice(source.indexOf('const CODES'),source.indexOf('const limit=')).matchAll(/^ ([A-Z_]+):'/gm)].map(x=>x[1]);
  assert.ok(codes.length>25);
  for(const code of codes)assert.notEqual(explainCause(code).title,'Onbekende oorzaak',code);
  assert.equal(redKind(['CALIBRATION_DEBT_OPEN','CHILD_CALL_FAILED']),'failure');
  assert.equal(redKind([]),'check');assert.equal(redKind(['NEW_CODE']),'check');
});
test('the search loop shows its own cause from its own receipt',()=>{
  const names=Object.keys(LOOP_LABELS);assert.equal(names.length,15);
  const rows=names.map(loop_key=>({loop_key,status:loop_key==='seo-opportunity-resolver'?'RED':'GREEN',checked_at:at,
    fresh_stage_count:8,required_stage_count:8,missing_stages:[],evidence:{guard_pass:loop_key!=='seo-opportunity-resolver'}}));
  const a=summarizeOneLoopAssurance(rows,{observedAt:at});
  const p=projectOriginalGuardDiagnostics(a,[{loop_key:'seo-opportunity-resolver',stage:'guard',observed_at:at,
    evidence:{pass:false,execution_proven:false,measurement_proven:false}}],{observedAt:at});
  assert.deepEqual(p.cases[0].reasons.map(x=>x.code),['SEARCH_IMPROVEMENT_OUTCOME_DUE']);
});
test('the admin endpoint serves it, a deploy follows and the stopped decision matches the agent rules',()=>{
  const endpoint=read('netlify/functions/powerhouse-one-loop-assurance.mjs');
  assert.ok(endpoint.indexOf('isPowerhouseAdmin(user')<endpoint.indexOf('loadAgentCollaboration({'));
  assert.match(read('tools/delivery/netlify-deployment-applicability.mjs'),/agent-collaboration-readback\.mjs/);
  assert.equal(OWNER_DECISIONS[0].status,'Stopgezet');
  assert.match(read('docs/brain/agent-rules-archive-2026.md'),/Vault-route stilgezet/);
  assert.equal(Object.keys(HANDOFF_CAUSES).length,4);
});
