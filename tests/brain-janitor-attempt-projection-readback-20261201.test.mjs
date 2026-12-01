import test from 'node:test';
import assert from 'node:assert/strict';
import {
 classifyActionsRun,observeNativeFailure,observeNativeFailureBatch
} from '../tools/delivery/github-actions-failure-observer.mjs';

// Real shape of run 46427286700 attempt 3: listing and attempt endpoint disagree on timestamps.
const run={id:46427286700,workflow_id:352481840,run_attempt:3,status:'completed',
 conclusion:'failure',head_sha:'5d2b7962195c5f1750e7634097540d2c410515ca',
 name:'Production Release Readback',event:'push'};
const listed=classifyActionsRun({...run,created_at:'2026-11-30T13:19:45Z',updated_at:'2026-11-30T13:30:22Z'});
const attempt=classifyActionsRun({...run,created_at:'2026-11-30T13:27:34Z',updated_at:'2026-11-30T13:30:23Z'});
const authority={origin:'https://fixture.supabase.co',headers:{}};
const stored=(item,patch={})=>({occurrence_id:item.occurrenceId,fingerprint:item.fingerprint,
 payload_sha256:item.payloadSha256,evidence:{...item.evidence},...patch});
const fetchReturning=(row,writes=[])=>async(url,options={})=>{
 if(options.method==='POST')writes.push(url);
 else assert.match(url,/select=occurrence_id,fingerprint,payload_sha256,evidence/);
 return {ok:true,json:async()=>[row]};
};

test('a timestamp-only projection difference is the same verified receipt',async()=>{
 assert.equal(listed.occurrenceId,attempt.occurrenceId);
 assert.notEqual(listed.payloadSha256,attempt.payloadSha256);
 const writes=[];
 const batch=await observeNativeFailureBatch([attempt],
  {authority,fetchImpl:fetchReturning(stored(listed),writes)});
 assert.deepEqual(batch,{recorded:0,already_verified:1});
 assert.equal(await observeNativeFailure(attempt,
  {authority,fetchImpl:fetchReturning(stored(listed),writes)}),'ALREADY_VERIFIED');
 assert.equal(writes.length,0);
});

test('any identity difference still fails closed',async()=>{
 const changes=[
  {head_sha:'a'.repeat(40)},{run_id:1},{workflow_id:1},{conclusion:'timed_out'},
  {workflow_name:'Other'},{event:'schedule'},{completed_at:'not-a-date'},{extra:true}
 ];
 const rows=changes.map(change=>stored(listed,{evidence:{...listed.evidence,...change}}));
 rows.push(stored(listed,{evidence:undefined}),stored(listed,{fingerprint:'other'}));
 for(const row of rows){
  await assert.rejects(observeNativeFailureBatch([attempt],
   {authority,fetchImpl:fetchReturning(row)}),/BRAIN_BATCH_READBACK_CONFLICT/);
  await assert.rejects(observeNativeFailure(attempt,
   {authority,fetchImpl:fetchReturning(row)}),/BRAIN_OCCURRENCE_CONFLICT/);
 }
});
