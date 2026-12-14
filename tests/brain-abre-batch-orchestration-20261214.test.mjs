import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {planRecoveryBatch} from '../tools/delivery/abre-batch-plan.mjs';
import {collectRecoveryBatch} from '../tools/delivery/abre-supervisor-plan.mjs';
import {RECOVERY_STAGES,recoveryScopeHash,reduceRecoveryReceipts,observeApprovedWriterPaths} from '../tools/delivery/recovery-authorization-gate.mjs';
const A='a'.repeat(40),B='b'.repeat(40),C='c'.repeat(40),D='d'.repeat(40),repo='owner/repo';
const brainPolicy=JSON.parse(readFileSync('config/brain-delivery-system.json')),hygienePolicy=JSON.parse(readFileSync('config/powerhouse-delivery-hygiene-v1.json')),adaptivePolicy=JSON.parse(readFileSync('config/powerhouse-adaptive-delivery-v1.json'));
const h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const p=(number,head,owner='owner-'+number,obligation='obligation-'+number)=>({number,state:'open',draft:false,head:{sha:head,ref:'fix/'+number,repo:{full_name:repo}},base:{sha:A,ref:'main',repo:{full_name:repo}},body:['Obligation-ID: '+obligation,'Writer-Lease-Owner: '+owner,'Writer-Lease-State: TERMINAL_DELIVERY','Writer-Lease-Head: '+head,'Writer-Lease-Main-Epoch: '+A,'Writer-Lease-Obligation: '+obligation].join('\n'),changed_files:1,mergeable:true});
const o=(pr,path,extra={})=>({number:pr.number,identityVerified:true,head:pr.head.sha,base:A,main:A,bodyHash:h(pr.body),files:[{filename:path}],changedFiles:1,checks:[],checksComplete:true,mergeable:true,behindBy:1,...extra});
const queue={queued:0,inProgress:0,pending:0,waiting:0,requested:0};
const plan=(prs,observations,extra={})=>planRecoveryBatch({repo,main:A,prs,observations,complete:true,queue,brainPolicy,hygienePolicy,...extra});
test('all PRs retained, distinct known independent scopes in one wave, no authorization',()=>{const a=p(1,B),b=p(2,C);const r=plan([a,b],[o(a,'blog/a/index.html'),o(b,'supabase/functions/a/index.ts')]);assert.equal(r.openCount,2);assert.equal(r.status,'BATCH_PLANNED');assert.deepEqual(r.preparationWaves,[[1,2]]);assert.equal(r.actualMutationBudget,0);assert.equal(r.rootCauseEquivalenceProven,false);assert.equal(r.mutationAuthority,false);});
test('shared path, rename origin, shared owner or obligation are conflicts, not duplicates',()=>{const a=p(1,B),b=p(2,C),c=p(3,D,'owner-1','obligation-1');const r=plan([a,b,c],[o(a,'blog/a/index.html'),o(b,'blog/b/index.html',{files:[{filename:'blog/b/index.html',previous_filename:'blog/a/index.html'}]}),o(c,'supabase/functions/a/index.ts')]);assert.ok(r.conflictEdges.some(e=>e[0]===1&&e[1]===2));assert.ok(r.conflictEdges.some(e=>e[0]===1&&e[1]===3));assert.ok(r.preparationWaves.every(w=>!(w.includes(1)&&w.includes(2))));assert.equal(r.openCount,3);});
test('unknown path, partial inventory, stale evidence, draft and absent writer cannot be independent preparation',()=>{const a=p(1,B),b=p(2,C);assert.equal(plan([a,b],[o(a,'blog/a/index.html')],{complete:false}).status,'INVENTORY_UNPROVEN');const r=plan([a,b],[o(a,'unknown-executable.zzz'),o(b,'blog/b/index.html',{head:D})]);assert.deepEqual(r.preparationWaves,[]);assert.deepEqual(r.deferred,[1,2]);assert.equal(r.mutationAuthority,false);});
test('common gate result is an observed blocker class, never root-equivalence or permission',()=>{const a=p(1,B),b=p(2,C);const check=x=>({id:x.number,head_sha:x.head.sha,name:'test',app:{id:15368},status:'completed',conclusion:'failure'});const r=plan([a,b],[o(a,'blog/a/index.html',{checks:[check(a)]}),o(b,'supabase/functions/a/index.ts',{checks:[check(b)]})]);const c=r.clusters.find(c=>c.signature==='GATE_CONCLUSION:test:failure');assert.deepEqual(c.prs,[1,2]);assert.equal(c.proofLevel,'OBSERVED_BLOCKER_CLASS_NOT_SHARED_ROOT');assert.equal(r.rootCauseEquivalenceProven,false);});
test('invalid queue counts or high pressure never create optional recovery budget',()=>{const a=p(1,B);for(const q of [{...queue,queued:'0'},{...queue,queued:8}])assert.equal(plan([a],[o(a,'blog/a/index.html')],{queue:q}).advisoryBudget,0);});
test('adapter reads independent candidate evidence with bounded concurrent workers; checks epoch again',async()=>{const a=p(1,B),b=p(2,C);let pending=0,peak=0;const reads=[];const read=async(path,paged)=>{reads.push(path);pending++;peak=Math.max(peak,pending);await new Promise(r=>setTimeout(r,3));pending--;if(path==='git/ref/heads/main')return {object:{sha:A}};if(path==='pulls?state=open&base=main&per_page=100')return [[a,b]];if(path==='pulls/1'||path==='pulls/2')return path.endsWith('1')?a:b;if(path.includes('/files?'))return [[{filename:path.includes('/1/')?'blog/a/index.html':'supabase/functions/a/index.ts'}]];if(path.includes('/check-runs?'))return [{total_count:0,check_runs:[]}];if(path.startsWith('compare/'))return {base_commit:{sha:A},behind_by:1};if(path.startsWith('actions/runs?'))return [{total_count:0,workflow_runs:[]}];throw Error(path);};const r=await collectRecoveryBatch({repo,main:A,prs:[a,b],brainPolicy,hygienePolicy,adaptivePolicy,read,concurrency:2});assert.equal(r.status,'BATCH_PLANNED');assert.equal(r.observedCount,2);assert.equal(r.prepared.length,2);assert.equal(peak,2);assert.equal(reads.filter(x=>x==='git/ref/heads/main').length,2);assert.equal(r.actualMutationBudget,0);});
test('adapter refuses incomplete native snapshots and drift',async()=>{const a=p(1,B);const read=async path=>path==='git/ref/heads/main'?{object:{sha:D}}:[];const r=await collectRecoveryBatch({repo,main:A,prs:[a],brainPolicy,hygienePolicy,adaptivePolicy,read});assert.equal(r.status,'INVENTORY_UNPROVEN');assert.equal(r.actualMutationBudget,0);});
const scope={repo,pr:1,owner:'writer',obligation:'obligation',branch:'fix/1',head:B,base:A,main:A,patchHash:'e'.repeat(64),paths:['blog/a/index.html']};
const rec=()=>RECOVERY_STAGES.map((stage,i)=>({stage,id:'receipt-'+i,previousReceipt:i?'receipt-'+(i-1):null,scopeHash:recoveryScopeHash(scope),observedAt:new Date(Date.UTC(2026,11,14,0,i)).toISOString(),reviewer:'independent',leaseId:'lease',generation:1,expiresAt:'2026-12-14T01:00:00Z',previousHead:B,newHead:C,head:C,checks:{test:'success','hygiene / admission':'success','CodeQL javascript-typescript':'success','CodeQL python':'success'},mergeSha:D,productionReceipt:'provider',releaseReceipt:'release',brainReceipt:'brain'}));
test('receipt reducer accepts nine ordered independently verified synthetic receipts but never grants authority',async()=>{const r=await reduceRecoveryReceipts({scope,receipts:rec(),verifyReceipt:async()=>true});assert.equal(r.status,'CLOSED_LOOP_PROVEN');assert.equal(r.verified.length,9);assert.equal(r.mutationAuthority,false);});
test('missing verifier, own approval, replay, scope drift, expired lease, wrong CAS or missing gate blocks',async()=>{assert.equal((await reduceRecoveryReceipts({scope,receipts:rec()})).reason,'TRUSTED_RECEIPT_VERIFIER_REQUIRED');for(const mutate of [r=>r[3].reviewer='writer',r=>r[2].id=r[1].id,r=>r[1].scopeHash='f'.repeat(64),r=>r[4].expiresAt='2026-12-14T00:04:30Z',r=>r[5].previousHead=D,r=>delete r[6].checks['CodeQL python'],r=>delete r[7].productionReceipt,r=>delete r[8].brainReceipt]){const rr=rec();mutate(rr);assert.equal((await reduceRecoveryReceipts({scope,receipts:rr,verifyReceipt:async()=>true})).status,'HOLD');}const r=await reduceRecoveryReceipts({scope,receipts:rec(),verifyReceipt:async x=>x.stage!=='OWNER_VERIFIED'});assert.deepEqual(r.verified,['DETECTED']);});
test('workflow invokes one batch observer; original mutation budget and protected jobs unchanged',()=>{const w=readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');assert.equal((w.match(/node tools\/delivery\/abre-supervisor-plan\.mjs/g)||[]).length,1);assert.match(w,/RECOVERY_PR_BUDGET: '1'/);assert.match(w,/authorized-patch-handoff:/);assert.match(w,/tests\/brain-abre-batch-orchestration-20261214\.test\.mjs/);});

test('deny-all and invalid native path policies cannot confer writer authority',()=>{for(const policy of [null,{contract:'wrong',paths:['tools/a']},{contract:'brain-writer-approved-paths-v1',paths:[]},{contract:'brain-writer-approved-paths-v1',paths:['tools/a']}]){const r=observeApprovedWriterPaths(policy);assert.equal(r.mutationAuthority,false);assert.equal(r.receiptAdaptersWired,false);}assert.equal(observeApprovedWriterPaths({contract:'brain-writer-approved-paths-v1',paths:[]}).status,'NO_APPROVED_WRITER_PATHS');});

// The security-sensitive learning gate executes all three evaluation modes.
// These are local fixtures only, never native runtime or production receipts.
const learningMode=process.env.POWERHOUSE_LEARNING_EVAL_MODE;
if(!learningMode||learningMode==='SHADOW')test('synthetic shadow mode: overlapping owner scopes and high queue pressure cannot acquire mutation authority',()=>{
 const a=p(1,B),b=p(2,C),c=p(3,D);const r=plan([a,b,c],[o(a,'blog/index.html'),o(b,'blog/index.html'),o(c,'supabase/functions/a/index.ts')],{queue:{...queue,queued:8}});
 assert.equal(r.status,'BATCH_PLANNED');assert.equal(r.openCount,3);assert.equal(r.advisoryBudget,0);assert.equal(r.actualMutationBudget,0);assert.equal(r.mutationAuthority,false);assert.equal(r.mergeAuthority,false);assert.ok(r.conflictEdges.some(e=>e[0]===1&&e[1]===2));assert.ok(r.preparationWaves.every(w=>!(w.includes(1)&&w.includes(2))));assert.equal(r.rootCauseEquivalenceProven,false);
});
if(!learningMode||learningMode==='CANARY')test('synthetic canary mode: even a plausible fixture cannot pass without independent verification of production and learning receipts',async()=>{
 const fixture=rec();const held=await reduceRecoveryReceipts({scope,receipts:fixture,verifyReceipt:async r=>r.stage!=='LIVE_VERIFIED'});
 assert.equal(held.status,'HOLD');assert.equal(held.next,'LIVE_VERIFIED');assert.equal(held.mutationAuthority,false);assert.equal(held.mergeAuthority,false);
 const incomplete=await reduceRecoveryReceipts({scope,receipts:fixture.slice(0,8),verifyReceipt:async()=>true});assert.equal(incomplete.status,'AWAITING_EVIDENCE');assert.equal(incomplete.next,'CLOSED_LOOP');assert.equal(incomplete.mutationAuthority,false);
});

// Independent Codex review #6430: native pagination may end on a full page.
for(const [label,count,pageSizes,duplicate,valid] of [
 ['99 complete',99,[99],false,true],['100 complete without sentinel',100,[100],false,true],
 ['100 complete with empty sentinel',100,[100,0],false,true],['100 truncated to 99',100,[99],false,false],
 ['99 over-reported as 100',99,[100],false,false],['100 duplicate filenames',100,[100],true,false],
 ['100 split into impossible short pages',100,[50,50],false,false],['100 oversized page',100,[101],false,false],
 ['101 beyond bounded scope',101,[100,1],false,false],['missing file page',100,[],false,false],
])test('exact file inventory page boundary: '+label,async()=>{
 const a={...p(1,B),changed_files:count};let index=0;
 const pages=pageSizes.map(size=>Array.from({length:size},()=>({filename:'blog/fixture-'+(duplicate?0:index++)+'/index.html'})));
 const read=async path=>{if(path==='git/ref/heads/main')return {object:{sha:A}};if(path==='pulls?state=open&base=main&per_page=100')return [[a]];if(path==='pulls/1')return a;if(path.includes('/files?'))return pages;if(path.includes('/check-runs?'))return [{total_count:0,check_runs:[]}];if(path.startsWith('compare/'))return {base_commit:{sha:A},behind_by:1};if(path.startsWith('actions/runs?'))return [{total_count:0,workflow_runs:[]}];throw Error(path);};
 const r=await collectRecoveryBatch({repo,main:A,prs:[a],brainPolicy,hygienePolicy,adaptivePolicy,read});assert.equal(r.status,'BATCH_PLANNED');assert.equal(r.openCount,1);assert.equal(r.observedCount,valid?1:0);assert.equal(r.prepared.length,valid?1:0);assert.equal(r.actualMutationBudget,0);assert.equal(r.mutationAuthority,false);if(valid)assert.equal(r.candidates[0].paths.length,count);
});

// Production run 49351772911: preserve safe, per-candidate evidence gaps without
// exposing native error strings or increasing the original recovery budget.
const snapshotRead=(a,b,override)=>async(path,paged,timeout)=>{
 const supplied=await override(path,paged,timeout);
 if(supplied!==undefined)return supplied;
 if(path==='git/ref/heads/main')return {object:{sha:A}};
 if(path==='pulls?state=open&base=main&per_page=100')return [[a,b]];
 if(path==='pulls/1'||path==='pulls/2')return path.endsWith('1')?a:b;
 if(path.includes('/files?'))return [[{filename:path.includes('/1/')?'blog/a/index.html':'supabase/functions/a/index.ts'}]];
 if(path.includes('/check-runs?'))return [{total_count:0,check_runs:[]}];
 if(path.startsWith('compare/'))return {base_commit:{sha:A},behind_by:1};
 if(path.startsWith('actions/runs?'))return [{total_count:0,workflow_runs:[]}];
 throw Error('unexpected path');
};
for(const [label,stage,reason,kind] of [
 ['before provider failure','PR_BEFORE','PROVIDER_READ_FAILED','before'],
 ['before head mismatch','PR_BEFORE','PR_IDENTITY_UNPROVEN','identity'],
 ['scope above limit','PR_BEFORE','PR_SCOPE_UNPROVEN','scope'],
 ['files pagination invalid','FILES','FILE_PAGES_UNPROVEN','pages'],
 ['files count mismatch','FILES','FILE_COUNT_UNPROVEN','count'],
 ['check envelope invalid','CHECKS','ENVELOPE_UNPROVEN','checks'],
 ['check total mismatch','CHECKS','COUNT_UNPROVEN','checkcount'],
 ['compare base mismatch','COMPARE','COMPARE_UNPROVEN','compare'],
 ['after provider failure','PR_AFTER','PROVIDER_READ_FAILED','after'],
 ['after mergeability drift','PR_AFTER','CANDIDATE_DRIFT','drift'],
])test('snapshot diagnostic isolation: '+label,async()=>{
 const a=p(1,B),b=p(2,C);let detailReads=0;const secret='PRIVATE_TOKEN_MUST_NOT_LEAK';
 const read=snapshotRead(a,b,async path=>{
  if(path==='pulls/1'){detailReads++;
   if(kind==='before'||(kind==='after'&&detailReads===2))throw Error(secret+' FILE_COUNT_UNPROVEN');
   if(kind==='identity')return {...a,head:{...a.head,sha:D}};
   if(kind==='scope')return {...a,changed_files:101};
   if(kind==='drift'&&detailReads===2)return {...a,mergeable:false};
  }
  if(path.includes('/pulls/1/files?')||path.startsWith('pulls/1/files?')){
   if(kind==='pages')return [null];
   if(kind==='count')return [[]];
  }
  if(path.startsWith('commits/'+B+'/check-runs?')){
   if(kind==='checks')return [{total_count:0,check_runs:null}];
   if(kind==='checkcount')return [{total_count:1,check_runs:[]}];
  }
  if(path==='compare/'+A+'...'+B&&kind==='compare')return {base_commit:{sha:D},behind_by:1};
 });
 const r=await collectRecoveryBatch({repo,main:A,prs:[a,b],brainPolicy,hygienePolicy,adaptivePolicy,read});
 assert.equal(r.status,'BATCH_PLANNED');assert.equal(r.observedCount,1);
 assert.deepEqual(r.snapshotDiagnostics.failedCandidates,[{number:1,stage,reason}]);
 assert.equal(r.snapshotDiagnostics.observedCount,1);assert.equal(r.snapshotDiagnostics.incompleteCount,1);
 assert.deepEqual(r.prepared.map(x=>x.number),[2]);assert.equal(r.actualMutationBudget,0);assert.equal(r.mutationAuthority,false);
 assert.equal(JSON.stringify(r).includes(secret),false);
});
test('snapshot diagnostic records queue and final inventory failure without granting authority',async()=>{
 const a=p(1,B),b=p(2,C);const read=snapshotRead(a,b,async path=>{
  if(path.startsWith('actions/runs?'))throw Error('SECRET_QUEUE');
  if(path==='pulls?state=open&base=main&per_page=100')return [[a]];
 });
 const r=await collectRecoveryBatch({repo,main:A,prs:[a,b],brainPolicy,hygienePolicy,adaptivePolicy,read});
 assert.equal(r.status,'INVENTORY_UNPROVEN');assert.equal(r.actualMutationBudget,0);
 assert.deepEqual(r.snapshotDiagnostics.globalFailures,[{stage:'QUEUE',reason:'PROVIDER_READ_FAILED'},{stage:'INVENTORY_FINAL',reason:'INVENTORY_DRIFT'}]);
 assert.equal(r.snapshotDiagnostics.observedCount,2);assert.equal(JSON.stringify(r).includes('SECRET_QUEUE'),false);
});
test('snapshot diagnostic initial main read fails closed and exposes no provider error text',async()=>{
 const a=p(1,B);const read=async()=>{throw Error('SECRET_MAIN');};
 const r=await collectRecoveryBatch({repo,main:A,prs:[a],brainPolicy,hygienePolicy,adaptivePolicy,read});
 assert.equal(r.status,'INVENTORY_UNPROVEN');assert.equal(r.reason,'MAIN_UNPROVEN');assert.equal(r.actualMutationBudget,0);
 assert.deepEqual(r.snapshotDiagnostics.globalFailures,[{stage:'MAIN_INITIAL',reason:'PROVIDER_READ_FAILED'}]);assert.equal(JSON.stringify(r).includes('SECRET_MAIN'),false);
});
test('snapshot diagnostic fully observed batch has empty failure inventory and unchanged authority',async()=>{
 const a=p(1,B),b=p(2,C);const read=snapshotRead(a,b,async()=>undefined);
 const r=await collectRecoveryBatch({repo,main:A,prs:[a,b],brainPolicy,hygienePolicy,adaptivePolicy,read});
 assert.equal(r.status,'BATCH_PLANNED');assert.deepEqual(r.snapshotDiagnostics.failedCandidates,[]);assert.deepEqual(r.snapshotDiagnostics.globalFailures,[]);
 assert.equal(r.snapshotDiagnostics.incompleteCount,0);assert.equal(r.observedCount,2);assert.equal(r.actualMutationBudget,0);assert.equal(r.mergeAuthority,false);
});
