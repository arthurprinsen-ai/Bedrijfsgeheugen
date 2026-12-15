// Inert transport module for independent review. No production caller is wired.
import { createHash } from 'node:crypto';
const SHA=/^[a-f0-9]{40}$/;
const HASH=/^[a-f0-9]{64}$/;
const hash=s=>createHash('sha256').update(s).digest('hex');
const REPO='arthurprinsen-ai/Bedrijfsgeheugen';
const MUTATION='mutation ExactHeadCommit($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }';
const fail=code=>{throw Error(code)};
function validPath(p){return typeof p==='string'&&p.length>0&&!p.startsWith('/')&&!p.includes('\\')&&!/[\x00-\x1f\x7f]/.test(p)&&p.split('/').every(s=>s&&s!=='.'&&s!=='..')&&!p.startsWith('.git')&&!p.startsWith('supabase/migrations/')&&p!=='supabase/migration-history.lock.json'&&!p.startsWith('config/brain-writer-approved-');}
export async function exactHeadCommit({branch,expectedHead,expectedMain,manifestSha256,writes,approvedPaths,authorizeImmediately,readHead,readFile,fetchImpl,token}) {
  if(typeof token!=='string'||!token||typeof fetchImpl!=='function'||typeof authorizeImmediately!=='function'||typeof readHead!=='function'||typeof readFile!=='function')fail('TRUSTED_CONTEXT_REQUIRED');
  if(!SHA.test(expectedHead||'')||!SHA.test(expectedMain||'')||!HASH.test(manifestSha256||'')||typeof branch!=='string'||(!branch.startsWith('writer/')&&!branch.startsWith('fix/'))||branch.includes('..')||branch.includes('//')||!/^[A-Za-z0-9._/-]+$/.test(branch))fail('INVALID_CANDIDATE');
  if(!Array.isArray(writes)||!writes.length||writes.length>20||!Array.isArray(approvedPaths)||new Set(approvedPaths).size!==approvedPaths.length)fail('INVALID_SCOPE');
  const paths=new Set();
  const snapshot=Object.freeze(writes.map(f=>{const {path,content,contentSha256,expectedOldSha256,expectedMainSha256}=f;if(!validPath(path)||!approvedPaths.includes(path)||paths.has(path))fail('INVALID_PATH');if(typeof content!=='string'||![contentSha256,expectedOldSha256,expectedMainSha256].every(x=>HASH.test(x||''))||hash(content)!==contentSha256)fail('INVALID_PATCH_DIGEST');paths.add(path);return Object.freeze({path,content,contentSha256,expectedOldSha256,expectedMainSha256})}));
  if(await readHead('main')!==expectedMain||await readHead(branch)!==expectedHead)fail('HEAD_OR_EPOCH_DRIFT');
  for(const f of snapshot){if(hash(await readFile(f.path,expectedHead))!==f.expectedOldSha256||hash(await readFile(f.path,expectedMain))!==f.expectedMainSha256)fail('SOURCE_DRIFT');}
  // The trusted caller must verify its real manifest authority and active lease here.
  // This module does not acquire a lease or claim cross-provider atomicity.
  if(await authorizeImmediately(Object.freeze({branch,expectedHead,expectedMain,manifestSha256,writes:snapshot}))!==true)fail('AUTHORIZATION_UNPROVEN');
  if(await readHead('main')!==expectedMain)fail('MAIN_EPOCH_DRIFT');
  const response=await fetchImpl('https://api.github.com/graphql',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({query:MUTATION,variables:{input:{branch:{repositoryNameWithOwner:REPO,branchName:branch},expectedHeadOid:expectedHead,message:{headline:'fix(brain): exact-head reviewed recovery'},fileChanges:{additions:snapshot.map(f=>({path:f.path,contents:Buffer.from(f.content,'utf8').toString('base64')}))}}}})});
  if(!response.ok)fail('PROVIDER_HTTP_'+response.status);
  const result=await response.json();if(result.errors?.length)fail('PROVIDER_CAS_REJECTED');
  const oid=result.data?.createCommitOnBranch?.commit?.oid;if(!SHA.test(oid||'')||oid===expectedHead)fail('PROVIDER_COMMIT_UNPROVEN');
  if(await readHead(branch)!==oid)fail('PROVIDER_HEAD_READBACK_MISMATCH');
  for(const f of snapshot)if(hash(await readFile(f.path,oid))!==f.contentSha256)fail('PROVIDER_CONTENT_READBACK_MISMATCH');
  const mainUnchanged=await readHead('main')===expectedMain;
  return Object.freeze({newHead:oid,mainUnchanged,releaseGate:mainUnchanged?'FULL_BRAIN_REQUIRED':'RECONCILIATION_REQUIRED',mergeAuthorized:false,productionVerified:false});
}
