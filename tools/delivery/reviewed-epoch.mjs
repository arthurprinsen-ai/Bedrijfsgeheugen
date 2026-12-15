// Standalone review-time validation proposal. Does not grant authority or write.
import { createHash } from 'node:crypto';
const SHA=/^[a-f0-9]{40}$/;
const HASH=/^[a-f0-9]{64}$/;
const hash=s=>createHash('sha256').update(s).digest('hex');
const fail=code=>{throw new Error(code)};
export async function resolveReviewedEpoch({manifest,manifestBytes,policy,invocationSha,checkoutSha,readMain,readPR,readFile,verifyAncestor}) {
  // Values and manifest bytes must come from the trusted protected-main checkout,
  // never from a PR or untrusted dispatch input. This module is not that trust boundary.
  if(!SHA.test(invocationSha||'')||checkoutSha!==invocationSha)fail('UNTRUSTED_EXECUTION_REVISION');
  if(typeof manifestBytes!=='string'||JSON.stringify(JSON.parse(manifestBytes))!==JSON.stringify(manifest))fail('MANIFEST_BYTES_MISMATCH');
  if(manifest?.contract!=='brain-writer-patch-handoff-v2'||policy?.contract!=='brain-writer-approved-paths-v1')fail('INVALID_CONTRACT');
  if(!SHA.test(manifest.expectedHead||'')||!SHA.test(manifest.expectedBase||'')||!SHA.test(manifest.reviewedMainSha||'')||!Number.isSafeInteger(manifest.prNumber)||manifest.prNumber<1||!manifest.obligation||!manifest.branch)fail('INVALID_IDENTITY');
  if(!Array.isArray(policy.paths)||!policy.paths.length||new Set(policy.paths).size!==policy.paths.length||!Array.isArray(manifest.files)||!manifest.files.length||manifest.files.length>20)fail('INVALID_SCOPE');
  const verifyIdentity=async()=>{
    const pr=await readPR(manifest.prNumber);
    if(!pr?.open||pr.headSha!==manifest.expectedHead||pr.baseSha!==manifest.expectedBase||pr.branch!==manifest.branch||pr.obligation!==manifest.obligation)fail('CANDIDATE_IDENTITY_DRIFT');
    if(await readMain()!==invocationSha)fail('MAIN_EPOCH_DRIFT');
  };
  await verifyIdentity();
  if(await verifyAncestor(manifest.reviewedMainSha,invocationSha)!==true)fail('REVIEWED_MAIN_NOT_ANCESTOR');
  const seen=new Set();
  for(const f of manifest.files){
    const p=f.path;
    if(typeof p!=='string'||!p||p.startsWith('/')||p.includes('\\')||p.split('/').some(x=>!x||x==='.'||x==='..')||p.startsWith('.git/')||p.startsWith('.github/workflows/')||p.startsWith('supabase/migrations/')||p==='supabase/migration-history.lock.json'||p.startsWith('config/brain-writer-approved-')||!policy.paths.includes(p)||seen.has(p))fail('PATH_NOT_APPROVED');
    seen.add(p);
    if(![f.expectedMainSha256,f.expectedOldSha256,f.contentSha256].every(v=>HASH.test(v||''))||typeof f.content!=='string'||hash(f.content)!==f.contentSha256)fail('INVALID_PATCH_DIGEST');
    const reviewed=await readFile(p,manifest.reviewedMainSha), current=await readFile(p,invocationSha), old=await readFile(p,manifest.expectedHead);
    if(typeof reviewed!=='string'||typeof current!=='string'||hash(reviewed)!==f.expectedMainSha256||hash(current)!==f.expectedMainSha256)fail('APPROVED_MAIN_SOURCE_DRIFT');
    if(typeof old!=='string'||hash(old)!==f.expectedOldSha256)fail('CANDIDATE_SOURCE_DRIFT');
  }
  await verifyIdentity();
  return Object.freeze({obligation:manifest.obligation,branch:manifest.branch,headSha:manifest.expectedHead,prBaseSha:manifest.expectedBase,executionMainSha:invocationSha,manifestSha256:hash(manifestBytes),writeAuthorized:false});
}


// Review evidence only for a prepared same-lineage recovery candidate.
// This deliberately does NOT use or extend the approved writer-path policy,
// grant a lease, approve a workflow write, or apply a ref update.
const gitObjectId=(type,bytes)=>createHash('sha1')
  .update(Buffer.from(type+' '+bytes.length+'\0')).update(bytes).digest('hex');
const validReviewPath=p=>typeof p==='string'&&p.length>0&&
  !p.includes('\0')&&!p.includes('\\')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..'&&x!=='.git');
const treeModes=Object.freeze({'040000':'tree','100644':'blob','100755':'blob','120000':'blob','160000':'commit'});
const sameEntry=(a,b)=>a===undefined?b===undefined:!!b&&a.sha===b.sha&&a.mode===b.mode&&a.type===b.type;
function verifiedLeaves(snapshot,root){
  if(snapshot?.sha!==root||snapshot.truncated!==false||!Array.isArray(snapshot.tree))fail('RECOVERY_TREE_INCOMPLETE');
  const entries=new Map(),children=new Map([['',[]]]);
  for(const entry of snapshot.tree){
    if(!validReviewPath(entry?.path)||!SHA.test(entry.sha||'')||
       treeModes[entry.mode]!==entry.type||entries.has(entry.path))fail('RECOVERY_TREE_ENTRY_INVALID');
    entries.set(entry.path,entry);
    if(entry.type==='tree')children.set(entry.path,[]);
  }
  for(const entry of entries.values()){
    const at=entry.path.lastIndexOf('/'),parent=at===-1?'':entry.path.slice(0,at),name=entry.path.slice(at+1);
    if(!children.has(parent))fail('RECOVERY_TREE_PARENT_INVALID');
    children.get(parent).push({entry,name});
  }
  // Reconstruct Git's tree hashes, including each directory and file mode.
  // A non-truncated but incomplete, substituted, or malformed list must fail.
  for(const [dir,items] of children){
    items.sort((a,b)=>Buffer.compare(Buffer.from(a.name+(a.entry.type==='tree'?'/':'')),Buffer.from(b.name+(b.entry.type==='tree'?'/':''))));
    const bytes=Buffer.concat(items.flatMap(({entry,name})=>[
      Buffer.from((entry.type==='tree'?'40000':entry.mode)+' '+name+'\0'),Buffer.from(entry.sha,'hex')
    ]));
    if(gitObjectId('tree',bytes)!==(dir?entries.get(dir).sha:root))fail('RECOVERY_TREE_DIGEST_MISMATCH');
  }
  return new Map([...entries].filter(([,e])=>e.type!=='tree'));
}
function changedPaths(a,b){
  return [...new Set([...a.keys(),...b.keys()])].filter(p=>!sameEntry(a.get(p),b.get(p))).sort();
}
export async function verifyPreparedRecoveryCandidate({expected,readMain,readPR,readCommit,readTree,readFile,verifyAncestor}={}){
  const x=expected||{};
  if(!['originalBase','originalHead','prBaseSha','mainSha','candidateSha'].every(k=>SHA.test(x[k]||''))||
     !Number.isSafeInteger(x.prNumber)||x.prNumber<1||!x.branch||x.branch==='main'||!x.obligation||
     !Array.isArray(x.paths)||!x.paths.length||x.paths.length>20||
     new Set(x.paths).size!==x.paths.length||!x.paths.every(validReviewPath)||
     !/^\.github\/workflows\/[a-zA-Z0-9._-]+\.ya?ml$/.test(x.workflowPath||'')||
     !x.paths.includes(x.workflowPath)||x.paths.filter(p=>p.startsWith('.github/workflows/')).length!==1||
     !Number.isSafeInteger(x.referenceCount)||x.referenceCount<1||x.referenceCount>20)fail('RECOVERY_REVIEW_IDENTITY_INVALID');
  const check=async()=>{
    const pr=await readPR(x.prNumber);
    if(!pr?.open||pr.headSha!==x.originalHead||pr.baseSha!==x.prBaseSha||pr.branch!==x.branch||pr.obligation!==x.obligation)fail('RECOVERY_REVIEW_PR_DRIFT');
    if(await readMain()!==x.mainSha)fail('RECOVERY_REVIEW_MAIN_DRIFT');
  };
  await check();
  if(await verifyAncestor(x.originalBase,x.originalHead)!==true||
     await verifyAncestor(x.originalBase,x.mainSha)!==true)fail('RECOVERY_REVIEW_ANCESTRY_UNPROVEN');
  const shas=[x.originalBase,x.originalHead,x.mainSha,x.candidateSha];
  const commits=await Promise.all(shas.map(readCommit));
  for(let i=0;i<commits.length;i++){
    if(commits[i]?.sha!==shas[i]||!SHA.test(commits[i]?.tree||'')||!Array.isArray(commits[i]?.parents))fail('RECOVERY_REVIEW_COMMIT_UNPROVEN');
  }
  if(JSON.stringify(commits[3].parents)!==JSON.stringify([x.originalHead,x.mainSha]))fail('RECOVERY_REVIEW_PARENT_MISMATCH');
  const maps=await Promise.all(commits.map(async c=>verifiedLeaves(await readTree(c.tree),c.tree)));
  const [base,old,main,candidate]=maps,scope=[...x.paths].sort();
  if(JSON.stringify(changedPaths(base,old))!==JSON.stringify(scope)||
     JSON.stringify(changedPaths(main,candidate))!==JSON.stringify(scope))fail('RECOVERY_REVIEW_SCOPE_MISMATCH');
  for(const p of scope){
    if(!sameEntry(base.get(p),main.get(p)))fail('RECOVERY_REVIEW_MAIN_PATH_DRIFT');
    const before=old.get(p),after=candidate.get(p);
    if(!before||!after)fail('RECOVERY_REVIEW_DELETION_DENIED');
    if(p!==x.workflowPath){
      if(!sameEntry(before,after))fail('RECOVERY_REVIEW_ORIGINAL_CHANGE_LOST');
      continue;
    }
    if(before.type!=='blob'||after.type!=='blob'||before.mode!=='100644'||after.mode!==before.mode)fail('RECOVERY_REVIEW_WORKFLOW_MODE_INVALID');
    const oldText=await readFile(p,x.originalHead),newText=await readFile(p,x.candidateSha);
    if(typeof oldText!=='string'||typeof newText!=='string'||
       gitObjectId('blob',Buffer.from(oldText))!==before.sha||gitObjectId('blob',Buffer.from(newText))!==after.sha)fail('RECOVERY_REVIEW_BLOB_UNPROVEN');
    const re=/(\buses:\s*actions\/setup-node@)v[45]\b/g;
    if([...oldText.matchAll(re)].length!==x.referenceCount||oldText.replace(re,'$1v7')!==newText)fail('RECOVERY_REVIEW_VERSION_ONLY_MISMATCH');
  }
  await check();
  return Object.freeze({state:'PREPARED_SOURCE_VERIFIED_REVIEW_ONLY',prNumber:x.prNumber,
    originalHead:x.originalHead,mainSha:x.mainSha,candidateSha:x.candidateSha,
    paths:Object.freeze(scope),referenceCount:x.referenceCount,writeAuthorized:false,mutationAuthority:false});
}
