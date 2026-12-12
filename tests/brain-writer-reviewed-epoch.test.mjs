import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveReviewedEpoch} from '../tools/delivery/reviewed-epoch.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const a='a'.repeat(40),b='b'.repeat(40),c='c'.repeat(40),d='d'.repeat(40),p='platform/agents/agent-team.mjs';
function fixture(){
 const manifest={contract:'brain-writer-patch-handoff-v2',prNumber:5940,expectedHead:a,expectedBase:b,reviewedMainSha:c,branch:'fix/original',obligation:'original',files:[{path:p,expectedMainSha256:hash('current main'),expectedOldSha256:hash('old branch'),content:'resolved',contentSha256:hash('resolved')}]};
 return {manifest,manifestBytes:JSON.stringify(manifest),policy:{contract:'brain-writer-approved-paths-v1',paths:[p]},invocationSha:d,checkoutSha:d,readMain:async()=>d,readPR:async()=>({open:true,headSha:a,baseSha:b,branch:'fix/original',obligation:'original'}),readFile:async(_,sha)=>sha===a?'old branch':'current main',verifyAncestor:async()=>true};
}
function changed(f,fn){fn(f.manifest);f.manifestBytes=JSON.stringify(f.manifest);return f;}
test('review commit advances main; old PR base remains separate; no write authorization',async()=>{const r=await resolveReviewedEpoch(fixture());assert.equal(r.executionMainSha,d);assert.equal(r.prBaseSha,b);assert.equal(r.writeAuthorized,false);});
test('checkout drift',async()=>await assert.rejects(resolveReviewedEpoch({...fixture(),checkoutSha:c}),/UNTRUSTED_EXECUTION_REVISION/));
test('manifest mismatch',async()=>await assert.rejects(resolveReviewedEpoch({...fixture(),manifestBytes:'{}'}),/MANIFEST_BYTES_MISMATCH/));
test('no approved paths',async()=>await assert.rejects(resolveReviewedEpoch({...fixture(),policy:{contract:'brain-writer-approved-paths-v1',paths:[]}}),/INVALID_SCOPE/));
test('unproven reviewed ancestry',async()=>await assert.rejects(resolveReviewedEpoch({...fixture(),verifyAncestor:async()=>false}),/REVIEWED_MAIN_NOT_ANCESTOR/));
test('wrong branch source',async()=>await assert.rejects(resolveReviewedEpoch({...fixture(),readFile:async()=> 'current main'}),/CANDIDATE_SOURCE_DRIFT/));
test('main path changed after review',async()=>await assert.rejects(resolveReviewedEpoch({...fixture(),readFile:async(_,sha)=>sha===a?'old branch':sha===c?'current main':'new main'}),/APPROVED_MAIN_SOURCE_DRIFT/));
test('main moves during verification',async()=>{let calls=0;await assert.rejects(resolveReviewedEpoch({...fixture(),readMain:async()=>++calls===1?d:c}),/MAIN_EPOCH_DRIFT/);});
test('candidate head moves during verification',async()=>{let calls=0;await assert.rejects(resolveReviewedEpoch({...fixture(),readPR:async()=>({open:true,headSha:++calls===1?a:d,baseSha:b,branch:'fix/original',obligation:'original'})}),/CANDIDATE_IDENTITY_DRIFT/);});
test('wrong obligation',async()=>await assert.rejects(resolveReviewedEpoch(changed(fixture(),m=>m.obligation='other')),/CANDIDATE_IDENTITY_DRIFT/));
test('tampered replacement',async()=>await assert.rejects(resolveReviewedEpoch(changed(fixture(),m=>m.files[0].content='other')),/INVALID_PATCH_DIGEST/));
test('unapproved path',async()=>await assert.rejects(resolveReviewedEpoch(changed(fixture(),m=>m.files[0].path='x')),/PATH_NOT_APPROVED/));
test('protected workflow remains denied even with allowlist',async()=>{const f=changed(fixture(),m=>m.files[0].path='.github/workflows/x.yml');f.policy.paths.push('.github/workflows/x.yml');await assert.rejects(resolveReviewedEpoch(f),/PATH_NOT_APPROVED/);});
test('permission policy files cannot be changed by the handoff',async()=>{const f=changed(fixture(),m=>m.files[0].path='config/brain-writer-approved-paths.json');f.policy.paths.push('config/brain-writer-approved-paths.json');await assert.rejects(resolveReviewedEpoch(f),/PATH_NOT_APPROVED/);});


// Native Git object proof: fixture hashes are actual Git SHA-1 object IDs.
import {verifyPreparedRecoveryCandidate} from '../tools/delivery/reviewed-epoch.mjs';
const objectId=(type,bytes)=>createHash('sha1').update(Buffer.from(type+' '+bytes.length+'\0')).update(bytes).digest('hex');
const blobId=s=>objectId('blob',Buffer.from(s));
function snapshot(files){
 const dirs=new Map([['',[]]]);
 for(const [path,value] of Object.entries(files)){
  const parts=path.split('/'),name=parts.pop(),parent=parts.join('/');
  for(let i=1;i<=parts.length;i++){
   const dir=parts.slice(0,i).join('/');
   if(!dirs.has(dir)){dirs.set(dir,[]);dirs.get(parts.slice(0,i-1).join('/')).push({path:dir,name:parts[i-1],mode:'040000',type:'tree'});}
  }
  dirs.get(parent).push({path,name,mode:value.mode||'100644',type:'blob',sha:blobId(value.text)});
 }
 const all=[];
 let root;
 for(const dir of [...dirs.keys()].sort((a,b)=>b.split('/').filter(Boolean).length-a.split('/').filter(Boolean).length)){
  const items=dirs.get(dir);
  items.sort((a,b)=>Buffer.compare(Buffer.from(a.name+(a.type==='tree'?'/':'')),Buffer.from(b.name+(b.type==='tree'?'/':''))));
  const bytes=Buffer.concat(items.flatMap(e=>[Buffer.from((e.type==='tree'?'40000':e.mode)+' '+e.name+'\0'),Buffer.from(e.sha,'hex')]));
  const sha=objectId('tree',bytes);
  for(const {name,...entry} of items)all.push(entry);
  if(!dir)root=sha;
  else {
   const parent=dir.split('/').slice(0,-1).join('/');
   dirs.get(parent).find(e=>e.path===dir).sha=sha;
  }
 }
 return {sha:root,truncated:false,tree:all};
}
function recoveryFixture(opts={}){
 const workflow='.github/workflows/terminal.yml',other='tools/delivery/replay.mjs',unrelated='docs/unrelated.md';
 const oldYml='name: test\njobs:\n  x:\n    steps:\n      - uses: actions/setup-node@v5\n      - run: echo preserve\n';
 const baseYml='name: test\njobs:\n  x:\n    steps:\n      - uses: actions/setup-node@v5\n';
 const baseFiles={[workflow]:{text:baseYml},[other]:{text:'original\n'},[unrelated]:{text:'old main\n'}};
 const oldFiles={...baseFiles,[workflow]:{text:oldYml},[other]:{text:'reviewed recovery\n'}};
 const mainFiles={...baseFiles,[unrelated]:{text:'new main\n'},...(opts.mainFiles||{})};
 const candidateFiles={...mainFiles,[workflow]:{text:oldYml.replace('@v5','@v7')},[other]:oldFiles[other],...(opts.candidateFiles||{})};
 const sha={base:'1'.repeat(40),old:'2'.repeat(40),main:'3'.repeat(40),candidate:'4'.repeat(40)};
 const files=[baseFiles,oldFiles,mainFiles,candidateFiles];
 const trees=files.map(snapshot);
 const commits=Object.values(sha).map((s,i)=>({sha:s,tree:trees[i].sha,parents:i===3?[sha.old,sha.main]:i===0?[]:[sha.base]}));
 const expected={prNumber:6313,branch:'fix/original',obligation:'original',originalBase:sha.base,originalHead:sha.old,prBaseSha:sha.base,mainSha:sha.main,candidateSha:sha.candidate,paths:[workflow,other],workflowPath:workflow,referenceCount:1};
 return {expected,readMain:async()=>sha.main,
  readPR:async()=>({open:true,headSha:sha.old,baseSha:sha.base,branch:'fix/original',obligation:'original'}),
  verifyAncestor:async()=>true,readCommit:async s=>commits.find(c=>c.sha===s),
  readTree:async s=>trees.find(t=>t.sha===s),
  readFile:async(p,s)=>files[Object.values(sha).indexOf(s)]?.[p]?.text};
}
test('complete hashed tree proves same-lineage version-only candidate without granting write authority',async()=>{
 const result=await verifyPreparedRecoveryCandidate(recoveryFixture());
 assert.equal(result.state,'PREPARED_SOURCE_VERIFIED_REVIEW_ONLY');
 assert.equal(result.writeAuthorized,false);assert.equal(result.mutationAuthority,false);
 assert.equal(result.paths.length,2);assert.equal(result.referenceCount,1);
});
test('recovery tree truncated even when declared root matches',async()=>{
 const f=recoveryFixture(),read=f.readTree;
 await assert.rejects(verifyPreparedRecoveryCandidate({...f,readTree:async s=>({...await read(s),truncated:true})}),/RECOVERY_TREE_INCOMPLETE/);
});
test('non-truncated but incomplete tree fails cryptographic reconstruction',async()=>{
 const f=recoveryFixture(),read=f.readTree;
 await assert.rejects(verifyPreparedRecoveryCandidate({...f,readTree:async s=>{const t=await read(s);return {...t,tree:t.tree.filter(e=>e.path!=='docs/unrelated.md')};}}),/RECOVERY_TREE_DIGEST_MISMATCH/);
});
test('duplicate path fails closed',async()=>{
 const f=recoveryFixture(),read=f.readTree;
 await assert.rejects(verifyPreparedRecoveryCandidate({...f,readTree:async s=>{const t=await read(s);return {...t,tree:[...t.tree,t.tree[0]]};}}),/RECOVERY_TREE_ENTRY_INVALID/);
});
test('orphan or parent-child path collision fails closed',async()=>{
 const f=recoveryFixture(),read=f.readTree;
 await assert.rejects(verifyPreparedRecoveryCandidate({...f,readTree:async s=>{const t=await read(s);return {...t,tree:t.tree.filter(e=>e.path!=='docs')};}}),/RECOVERY_TREE_PARENT_INVALID/);
});
test('new unrelated candidate change is rejected',async()=>{
 await assert.rejects(verifyPreparedRecoveryCandidate(recoveryFixture({candidateFiles:{'docs/unrelated.md':{text:'unexpected\n'}}})),/RECOVERY_REVIEW_SCOPE_MISMATCH/);
});
test('changed main content within original scope is rejected',async()=>{
 await assert.rejects(verifyPreparedRecoveryCandidate(recoveryFixture({mainFiles:{'tools/delivery/replay.mjs':{text:'new protected main behavior\n'}}})),/RECOVERY_REVIEW_MAIN_PATH_DRIFT/);
});
test('old functional changes must be preserved exactly',async()=>{
 await assert.rejects(verifyPreparedRecoveryCandidate(recoveryFixture({candidateFiles:{'tools/delivery/replay.mjs':{text:'lost original recovery\n'}}})),/RECOVERY_REVIEW_ORIGINAL_CHANGE_LOST/);
});
test('workflow version change cannot remove an existing command',async()=>{
 await assert.rejects(verifyPreparedRecoveryCandidate(recoveryFixture({candidateFiles:{'.github/workflows/terminal.yml':{text:'name: test\njobs:\n  x:\n    steps:\n      - uses: actions/setup-node@v7\n'}}})),/RECOVERY_REVIEW_VERSION_ONLY_MISMATCH/);
});
test('workflow mode and blob substitutions are rejected',async()=>{
 await assert.rejects(verifyPreparedRecoveryCandidate(recoveryFixture({candidateFiles:{'.github/workflows/terminal.yml':{mode:'100755',text:'name: test\njobs:\n  x:\n    steps:\n      - uses: actions/setup-node@v7\n      - run: echo preserve\n'}}})),/RECOVERY_REVIEW_WORKFLOW_MODE_INVALID/);
 const f=recoveryFixture();await assert.rejects(verifyPreparedRecoveryCandidate({...f,readFile:async()=> 'substituted source'}),/RECOVERY_REVIEW_BLOB_UNPROVEN/);
});
test('parent order and missing native ancestry are rejected',async()=>{
 const f=recoveryFixture(),read=f.readCommit;
 await assert.rejects(verifyPreparedRecoveryCandidate({...f,readCommit:async s=>{const c=await read(s);return s===f.expected.candidateSha?{...c,parents:[...c.parents].reverse()}:c;}}),/RECOVERY_REVIEW_PARENT_MISMATCH/);
 await assert.rejects(verifyPreparedRecoveryCandidate({...f,verifyAncestor:async()=>false}),/RECOVERY_REVIEW_ANCESTRY_UNPROVEN/);
});
test('main and candidate identities are checked again after verification',async()=>{
 const f=recoveryFixture();let calls=0;
 await assert.rejects(verifyPreparedRecoveryCandidate({...f,readMain:async()=>++calls===1?f.expected.mainSha:'5'.repeat(40)}),/RECOVERY_REVIEW_MAIN_DRIFT/);
 const g=recoveryFixture(),read=g.readPR;calls=0;
 await assert.rejects(verifyPreparedRecoveryCandidate({...g,readPR:async()=>{const p=await read();return ++calls===1?p:{...p,headSha:'5'.repeat(40)};}}),/RECOVERY_REVIEW_PR_DRIFT/);
});


import {reviewPreparedRecovery} from '../tools/delivery/writer-authorized-runner.mjs';
function nativeRecoveryFixture({truncate=false}={}){
 const f=recoveryFixture(),requests=[];
 const x=f.expected;
 const response=value=>({ok:true,status:200,json:async()=>value});
 const fetchImpl=async(url,options)=>{
  const u=new URL(url);
  assert.equal(u.origin,'https://api.github.com');
  assert.equal(options.method,'GET','review must never mutate GitHub');
  assert.equal(options.redirect,'error');
  const prefix='/repos/arthurprinsen-ai/Bedrijfsgeheugen';
  assert.ok(u.pathname.startsWith(prefix+'/'));
  const route=u.pathname.slice(prefix.length);requests.push(route);
  if(route==='/git/ref/heads/main')return response({object:{sha:await f.readMain()}});
  if(route==='/pulls/'+x.prNumber)return response({number:x.prNumber,state:'open',
   body:'Obligation-ID: '+x.obligation,
   head:{sha:x.originalHead,ref:x.branch,repo:{full_name:'arthurprinsen-ai/Bedrijfsgeheugen'}},
   base:{sha:x.prBaseSha,ref:'main',repo:{full_name:'arthurprinsen-ai/Bedrijfsgeheugen'}}});
  if(route.startsWith('/compare/')){
   const [base,head]=route.slice('/compare/'.length).split('...');
   assert.equal(await f.verifyAncestor(base,head),true);
   return response({base_commit:{sha:base},merge_base_commit:{sha:base},behind_by:0,ahead_by:1,status:'ahead'});
  }
  if(route.startsWith('/git/commits/')){
   const c=await f.readCommit(route.slice('/git/commits/'.length));
   return response({...c,tree:{sha:c.tree},parents:c.parents.map(sha=>({sha}))});
  }
  if(route.startsWith('/git/trees/')){
   assert.equal(u.search,'?recursive=1');
   const t=await f.readTree(route.slice('/git/trees/'.length));
   return response({...t,truncated:truncate});
  }
  if(route.startsWith('/contents/')){
   const p=decodeURIComponent(route.slice('/contents/'.length));
   const source=await f.readFile(p,u.searchParams.get('ref'));
   return response({encoding:'base64',content:Buffer.from(source).toString('base64')});
  }
  throw Error('UNEXPECTED_TEST_ROUTE:'+route);
 };
 return {options:{owner:'arthurprinsen-ai',repo:'Bedrijfsgeheugen',githubToken:'synthetic-test-read-token',expected:x,fetchImpl},requests};
}
test('native recovery review uses existing adapter with exclusively GET operations',async()=>{
 const f=nativeRecoveryFixture();
 const result=await reviewPreparedRecovery(f.options);
 assert.equal(result.state,'PREPARED_SOURCE_VERIFIED_REVIEW_ONLY');
 assert.equal(result.writeAuthorized,false);assert.equal(result.mutationAuthority,false);
 assert.equal(f.requests.filter(p=>p.startsWith('/git/trees/')).length,4);
 assert.equal(f.requests.filter(p=>p==='/git/ref/heads/main').length,2);
});
test('native adapter rejects truncated provider trees before reviewer can accept them',async()=>{
 const f=nativeRecoveryFixture({truncate:true});
 await assert.rejects(reviewPreparedRecovery(f.options),/NATIVE_TREE_INCOMPLETE/);
});


// The security learning compiler runs the focused suite in all three modes.
// These deterministic fixtures deliberately never contact a live provider.
test('security shadow: two independent native read-only reviews yield identical evidence',async()=>{
 const first=nativeRecoveryFixture(),second=nativeRecoveryFixture();
 const a=await reviewPreparedRecovery(first.options),b=await reviewPreparedRecovery(second.options);
 assert.deepEqual(a,b);assert.equal(a.writeAuthorized,false);assert.equal(a.mutationAuthority,false);
 assert.deepEqual(first.requests,second.requests);
});
test('security canary: tampered candidate and incomplete provider proof never yield authority',async()=>{
 const f=recoveryFixture({candidateFiles:{'.github/workflows/terminal.yml':{text:'name: tampered\njobs:\n  x:\n    steps:\n      - uses: actions/setup-node@v7\n'}}});
 await assert.rejects(verifyPreparedRecoveryCandidate(f),/RECOVERY_REVIEW_VERSION_ONLY_MISMATCH/);
 const n=nativeRecoveryFixture({truncate:true});
 await assert.rejects(reviewPreparedRecovery(n.options),/NATIVE_TREE_INCOMPLETE/);
 const denied=changed(fixture(),m=>m.files[0].path='.github/workflows/terminal.yml');
 denied.policy.paths.push('.github/workflows/terminal.yml');
 await assert.rejects(resolveReviewedEpoch(denied),/PATH_NOT_APPROVED/);
});
