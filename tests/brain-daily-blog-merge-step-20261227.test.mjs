import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REQUIRED,mergeDecision,mergeWhenReady} from '../tools/content-growth/merge-ready-daily-blog.mjs';
const sha='f11579f48e77577fc987d5020ed7d206c82f8727', repository='arthurprinsen-ai/Bedrijfsgeheugen', date='2026-12-27';
const run=(name,extra={})=>({name,head_sha:sha,app:{id:15368},status:'completed',conclusion:'success',started_at:'2026-12-27T14:29:00Z',...extra});
const state=(extra={},pr={})=>({date,repository,behind:0,checkRuns:REQUIRED.map(name=>run(name)),
  pr:{merged:false,state:'open',draft:false,auto_merge:{merge_method:'squash'},base:{ref:'main'},head:{sha,ref:`automation/powerhouse-blog-${date}`,repo:{full_name:repository}},...pr},...extra});
const replace=(name,extra)=>REQUIRED.map(item=>run(item,item===name?extra:{}));

test('replay of 27 December: all required checks green on the exact head is ready',()=>assert.equal(mergeDecision(state()),'READY'));
test('nothing merges while a required check is missing, running, red, foreign or for another commit',()=>{
  for(const name of REQUIRED){
    assert.equal(mergeDecision(state({checkRuns:state().checkRuns.filter(item=>item.name!==name)})),'PENDING');
    assert.equal(mergeDecision(state({checkRuns:replace(name,{status:'in_progress',conclusion:null})})),'PENDING');
    for(const conclusion of ['failure','cancelled','skipped','neutral','action_required'])assert.equal(mergeDecision(state({checkRuns:replace(name,{conclusion})})),'FAILED');
    assert.equal(mergeDecision(state({checkRuns:replace(name,{app:{id:1}})})),'PENDING');
    assert.equal(mergeDecision(state({checkRuns:replace(name,{head_sha:'0'.repeat(40)})})),'PENDING');
  }
  assert.equal(mergeDecision(state({checkRuns:[...state().checkRuns,run('test',{conclusion:'failure',started_at:'2026-12-27T15:00:00Z'})]})),'FAILED');
});
test('a person can hold the blog and only the same-date candidate is merged',()=>{
  assert.equal(mergeDecision(state({}, {auto_merge:null})),'HOLD');
  assert.equal(mergeDecision(state({}, {draft:true})),'HOLD');
  assert.equal(mergeDecision(state({}, {state:'closed'})),'CLOSED');
  assert.equal(mergeDecision(state({}, {head:{sha,ref:'other',repo:{full_name:repository}}})),'IDENTITY_MISMATCH');
  assert.equal(mergeDecision(state({behind:6})),'BEHIND');
});
test('it waits for the checks and merges only the verified head',async()=>{
  const states=[state({checkRuns:[]}),state()], merged=[];
  assert.equal(await mergeWhenReady({read:async()=>states.shift(),merge:async head=>{merged.push(head);return true;},wait:async()=>{}}),'MERGED');
  assert.deepEqual(merged,[sha]);
  assert.equal(await mergeWhenReady({read:async()=>state(),merge:async()=>false,wait:async()=>{}}),'MERGE_REFUSED');
  assert.equal(await mergeWhenReady({read:async()=>state({checkRuns:[]}),merge:async()=>assert.fail('merged too early'),wait:async()=>{},attempts:3}),'PENDING');
});
test('the workflow uses the protected route, runs after the checks start and restarts at most three times',()=>{
  const workflow=readFileSync(new URL('../.github/workflows/powerhouse-daily-blog.yml',import.meta.url),'utf8');
  const heal=workflow.indexOf('- name: Self-heal required checks'), step=workflow.indexOf('- name: Merge the candidate after'), proof=workflow.indexOf('- name: Reconcile merged daily blog');
  assert.ok(heal>0&&heal<step&&step<proof);
  const body=workflow.slice(step,proof);
  assert.match(body,/git show "\$GITHUB_SHA:tools\/content-growth\/merge-ready-daily-blog\.mjs"/);
  assert.match(body,/0\|1\|2\) ;; \*\)[^\n]*exit 1/);
  assert.doesNotMatch(body+readFileSync(new URL('../tools/content-growth/merge-ready-daily-blog.mjs',import.meta.url),'utf8'),/--admin|bypass/i);
});
