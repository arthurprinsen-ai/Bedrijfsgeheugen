import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readGithubDelivery, readNetlifyProduction, recordDeliveryEvidence } from '../supabase/functions/_shared/delivery-evidence.mjs';

const MAIN='a'.repeat(40),HEAD='b'.repeat(40),DEPLOY='c'.repeat(24);
const now=new Date('2026-12-27T18:45:00Z');
const run=(name,over={})=>({id:1,name,app:{id:15368},status:'completed',conclusion:'success',started_at:'2026-12-27T17:00:00Z',completed_at:'2026-12-27T17:05:00Z',...over});
const world=()=>({
  branch:{protected:true,commit:{sha:MAIN},protection:{required_status_checks:{checks:[{context:'test',app_id:15368},{context:'CodeQL python',app_id:15368}]}}},
  pulls:[{number:7,html_url:'u',merged_at:'2026-12-27T17:10:00Z',merge_commit_sha:MAIN,base:{ref:'main'},head:{sha:HEAD}}],
  runs:[run('test'),run('CodeQL python')],
  live:{context:'production',commit_ref:MAIN,deploy_id:DEPLOY},
  immutable:{context:'production',commit_ref:MAIN,deploy_id:DEPLOY},
  home:'<title>Home</title>',compare:{status:'identical',ahead_by:0},status:200,
});
const fetcher=w=>async url=>{
  const body=url.includes('/branches/main')?w.branch:url.endsWith('/pulls')?w.pulls:url.includes('/check-runs')?{check_runs:w.runs}
    :url.includes('/compare/')?w.compare:url.includes(`${DEPLOY}--`)?w.immutable:url.includes('/release.json')?w.live:w.home;
  return new Response(typeof body==='string'?body:JSON.stringify(body),{status:w.status});
};
const github=w=>readGithubDelivery({fetchImpl:fetcher(w),now});
const netlify=w=>readNetlifyProduction({fetchImpl:fetcher(w),now});

test('complete sources give one observation per release and hour',async()=>{
  const g=await github(world()),n=await netlify(world());
  assert.equal(g.external_event_id,MAIN);
  assert.deepEqual(Object.keys(g.evidence.required_checks),['test','CodeQL python']);
  assert.equal(g.dedupe_key,`github-delivery:${MAIN}:2026-12-27T18`);
  assert.equal(n.external_event_id,DEPLOY);
  assert.equal(n.evidence.latest_main_parity_proven,true);
});

test('a missing, failed, pending or foreign required check is never evidence',async()=>{
  for(const runs of [[run('test')],[run('test'),run('CodeQL python',{conclusion:'failure'})],[run('test'),run('CodeQL python',{status:'in_progress',conclusion:null})],[run('test'),run('CodeQL python',{app:{id:9}})]])
    await assert.rejects(github({...world(),runs}),/REQUIRED_CHECK_NOT_GREEN:CodeQL python/);
});

test('the latest result of a check counts',async()=>{
  const old=run('test',{id:2,conclusion:'failure',started_at:'2026-12-27T16:00:00Z'});
  assert.equal((await github({...world(),runs:[old,...world().runs]})).evidence.required_checks.test.conclusion,'success');
  const late=run('test',{id:3,conclusion:'failure',started_at:'2026-12-27T17:30:00Z'});
  await assert.rejects(github({...world(),runs:[...world().runs,late]}),/REQUIRED_CHECK_NOT_GREEN:test/);
});

test('unprotected main or a commit without merged pull request is never evidence',async()=>{
  await assert.rejects(github({...world(),branch:{...world().branch,protected:false}}),/MAIN_PROTECTION_NOT_READABLE/);
  await assert.rejects(github({...world(),pulls:[]}),/MAIN_COMMIT_WITHOUT_MERGED_PR/);
});

test('live identity must match the permanent deploy and be on main',async()=>{
  await assert.rejects(netlify({...world(),immutable:{commit_ref:HEAD,deploy_id:DEPLOY}}),/IMMUTABLE_DEPLOY_MISMATCH/);
  await assert.rejects(netlify({...world(),live:{...world().live,context:'deploy-preview'}}),/LIVE_CONTEXT_NOT_PRODUCTION/);
  await assert.rejects(netlify({...world(),compare:{status:'diverged',ahead_by:1}}),/LIVE_COMMIT_NOT_ON_MAIN/);
  const behind=await netlify({...world(),compare:{status:'ahead',ahead_by:2}});
  assert.equal(behind.evidence.latest_main_parity_proven,false);
  assert.equal(behind.evidence.main_commits_not_live,2);
});

test('one failing source writes nothing and does not stop the other',async()=>{
  const calls=[];
  const rpc=async(name,args)=>{calls.push([name,args.p_source_key]);return {error:null};};
  const result=await recordDeliveryEvidence({fetchImpl:fetcher({...world(),runs:[]}),rpc,now:()=>now});
  assert.equal(result['github-delivery'].recorded,false);
  assert.equal(result['netlify-production'].recorded,true);
  assert.deepEqual(calls,[['powerhouse_record_source_observation_v1','netlify-production']]);
  const down=await recordDeliveryEvidence({fetchImpl:fetcher({...world(),status:503}),rpc,now:()=>now});
  assert.deepEqual(Object.values(down).map(x=>x.error),['HTTP_503','HTTP_503']);
  const refused=await recordDeliveryEvidence({fetchImpl:fetcher(world()),rpc:async()=>({error:{message:'x'}}),now:()=>now});
  assert.ok(Object.values(refused).every(x=>x.recorded===false));
});

test('the hourly function records evidence only after scheduler authorization',()=>{
  const edge=fs.readFileSync('supabase/functions/powerhouse-visual-assurance-sync/index.ts','utf8');
  assert.ok(edge.indexOf('if(!auth.ok)')>0&&edge.indexOf('EdgeRuntime.waitUntil(recordDeliveryEvidence')>edge.indexOf('if(!auth.ok)'));
});
