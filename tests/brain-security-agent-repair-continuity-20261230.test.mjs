import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeSecurityRepairContinuity,loadSecurityRepairContinuity} from '../brain/observability/failure-coverage-projection.mjs';
import {agentPassportMarkup,projectAgentPassports} from '../portal-v2/modules/agent-passports.js';

const now='2026-12-30T21:40:00Z';
const clock=Date.parse(now);
const at='2026-12-26T18:34:00.001Z';
const fingerprint='powerhouse|security|browser-write-on-view|v1';
const incident={fingerprint,maturity:'PROVEN',last_seen_at:at,proven_fix:'fixture only',prevention_rule:'fixture only',regression_ref:'fixture only'};
const repair={action:'repair:BROWSER_WRITE_ON_VIEW',source:'scheduled_scan',detected_at:at,table_schema:'public',table_name:'fixture_one'};
const repairs=[repair,{...repair,table_name:'fixture_two'}];
const sweep={onderdeel:'powerhouse-security-sweep-v1',gemeten_op:'2026-12-30T04:48:00Z',status:'waarschuwing',gegevens:{open:[],evidence:['untrusted source data must not be copied']}};
const proof=(changes={})=>summarizeSecurityRepairContinuity({incident,repairs,sweep,observedAt:now,...changes});

test('native repair, exact proven failure and later clean sweep show narrowly scoped historical continuity',()=>{
 const result=proof();
 assert.equal(result.status,'HISTORICAL_REPAIR_PERSISTENCE_OBSERVED');
 assert.equal(result.repairedObjects,2);
 assert.equal(result.currentSweepStatus,'waarschuwing');
 assert.equal(result.fullSecurityProven,false);
 assert.equal(result.independentSkillEvaluation,false);
 assert.equal(result.latestSweepAt,sweep.gemeten_op);
 assert.doesNotMatch(JSON.stringify(result),/fixture_one|fixture_two|untrusted source data|fixture only/);
});
test('rejects duplicate objects, wrong class or source, mismatched time, unproven or incomplete incident',()=>{
 for(const bad of [
  {repairs:[repair,repair]}, {repairs:[{...repair,action:'other'}]}, {repairs:[{...repair,source:'untrusted'}]},
  {repairs:[{...repair,detected_at:'2026-12-26T18:35:00Z'}]}, {repairs:[]},
  {incident:{...incident,maturity:'VALIDATED'}}, {incident:{...incident,regression_ref:''}},
  {incident:{...incident,fingerprint:'other'}}, {incident:{...incident,last_seen_at:'bad'}}
 ]) assert.equal(proof(bad).status,'UNPROVEN');
});
test('no historical continuity claim for stale, future, non-clean or too-early sweep',()=>{
 for(const bad of [
  {...sweep,gemeten_op:'2026-12-26T19:00:00Z'}, {...sweep,gemeten_op:'2026-12-28T00:00:00Z'},
  {...sweep,gemeten_op:'2026-12-31T00:00:00Z'}, {...sweep,gegevens:{open:[{}]}},
  {...sweep,gegevens:{open:0}}, {...sweep,status:'fout'}, {...sweep,onderdeel:'other'}
 ]) assert.equal(proof({sweep:bad}).status,'UNPROVEN');
});
test('only authorized admin display receives the narrow result, never customer or full-skill proof',()=>{
 const p=proof();
 const customer=agentPassportMarkup([{actor:'security',time:now,verified:true}],{audience:'customer',now:clock,securityRepairContinuity:p});
 assert.doesNotMatch(customer,/Historisch herstelbewijs|2 objecten/);
 const admin=agentPassportMarkup([],{audience:'admin',now:clock,securityRepairContinuity:p});
 assert.match(admin,/Historisch herstelbewijs/);
 assert.match(admin,/2 objecten/);
 assert.match(admin,/waarschuwing/);
 assert.doesNotMatch(admin,/fixture_one|fixture_two/);
 const roles=projectAgentPassports([],{audience:'admin',now:clock,securityRepairContinuity:p});
 const security=roles.find(r=>r.id==='security');
 assert.equal(security.skillProof,false);assert.equal(security.independentEvaluation,false);
 assert.equal(security.learningProof,false);assert.equal(security.valueProof,false);
 assert.equal(roles.filter(r=>r.repairContinuity).length,1);
 for(const wrong of [{...p,observedAt:'2026-12-29T00:00:00Z'},{...p,repairedObjects:'<img>'},{...p,fullSecurityProven:true}]){
  assert.doesNotMatch(agentPassportMarkup([],{audience:'admin',now:clock,securityRepairContinuity:wrong}),/Historisch herstelbewijs/);
 }
 assert.doesNotMatch(agentPassportMarkup([],{audience:'admin',now:clock,stale:true,securityRepairContinuity:p}),/Historisch herstelbewijs/);
});
test('provider reader verifies exact count and only returns minimized role evidence',async()=>{
 const urls=[];
 const fetchImpl=async(url)=>{
  urls.push(url);
  if(url.includes('brain_failure_registry'))return new Response(JSON.stringify([incident]));
  if(url.includes('bg_gezondheid'))return new Response(JSON.stringify([sweep]));
  return new Response(JSON.stringify(repairs),{headers:{'content-range':'0-1/2'}});
 };
 const args={baseUrl:'https://fixture.invalid',key:'test-only-not-secret',fetchImpl,observedAt:now};
 const p=await loadSecurityRepairContinuity(args);
 assert.equal(p.status,'HISTORICAL_REPAIR_PERSISTENCE_OBSERVED');
 assert.equal(urls.length,3);
 assert.ok(urls.some(u=>u.includes('detected_at=eq.')));
 const incomplete=await loadSecurityRepairContinuity({...args,fetchImpl:async(url)=>url.includes('powerhouse_security_guard_events')?new Response(JSON.stringify(repairs),{headers:{'content-range':'0-1/3'}}):fetchImpl(url)});
 assert.equal(incomplete.status,'UNPROVEN');
});
test('existing admin agent intelligence tab consumes the exact server summary; no source rows in client', async()=>{
 const {agentIntelligenceMarkup}=await import('../portal-v2/modules/agent-intelligence-analytics.js');
 const {readFileSync}=await import('node:fs');
 const markup=agentIntelligenceMarkup({runtime:{systemMap:{failureCoverage:{securityRepairContinuity:proof()}}},now:clock});
 assert.match(markup,/Historisch herstelbewijs/);
 assert.doesNotMatch(markup,/fixture_one|fixture_two|brain_failure_registry/);
 const source=readFileSync('netlify/functions/powerhouse-observability.mjs','utf8');
 const gate=source.indexOf('if(!isPowerhouseAdmin(user');
 const projection=source.indexOf("includeSecurityRepairContinuity:tenantId==='canonical'||tenantId==='bedrijfsgeheugen'");
 assert.ok(gate>0&&projection>gate);
 assert.equal((source.match(/includeSecurityRepairContinuity:/g)||[]).length,1);
});
