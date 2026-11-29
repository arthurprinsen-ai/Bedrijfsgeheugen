// Read-only adapter. The protected caller must authenticate its checkout and provider.
// This proposed contract does not create grants or activate any writer.
import {createHash} from 'node:crypto';
const sha=/^[a-f0-9]{40}$/;
const keys=['repository','prNumber','owner','obligation','branch','head','main','revision'];
const same=(a,b)=>keys.filter(k=>k!=='main').every(k=>a?.[k]===b?.[k]);
export function createProtectedGrantReader({github,checkoutSha,invocationSha,policyBytes,manifestBytes,clock=Date.now}={}) {
 if(!sha.test(checkoutSha??'')||checkoutSha!==invocationSha||typeof github?.readFile!=='function'||typeof github?.readHead!=='function'||typeof github?.readReviewedPR!=='function'||typeof github?.verifyReviewedAncestor!=='function')throw Error('PROTECTED_CONTEXT_REQUIRED');
 return async candidate=>{
  if(candidate?.repository!=='arthurprinsen-ai/Bedrijfsgeheugen'||candidate.main!==checkoutSha)return null;
  const [policyNative,manifestNative]=await Promise.all([github.readFile('config/brain-writer-approved-paths.json',checkoutSha),github.readFile('config/brain-writer-approved-handoff.json',checkoutSha)]);
  if(typeof policyBytes!=='string'||typeof manifestBytes!=='string'||policyNative!==policyBytes||manifestNative!==manifestBytes)return null;
  const policy=JSON.parse(policyNative),manifest=JSON.parse(manifestNative);
  if(policy.contract!=='brain-writer-approved-paths-v1'||!Array.isArray(policy.paths)||!policy.paths.length||new Set(policy.paths).size!==policy.paths.length)return null;
  // Explicit owner grant must be separately reviewed in protected configuration.
  const grant=manifest.ownerGrant;
  if(manifest.contract!=='brain-writer-patch-handoff-v2'||!grant||grant.contract!=='writer-owner-grant-v1'||grant.state!=='AUTHORIZED'||!same(candidate,grant)||Object.hasOwn(grant,'main')||!sha.test(grant.reviewedMainSha??'')||grant.reviewedMainSha!==manifest.reviewedMainSha||grant.reviewedMainSha===checkoutSha||manifest.prNumber!==candidate.prNumber||manifest.obligation!==candidate.obligation||manifest.branch!==candidate.branch||manifest.expectedHead!==candidate.head)return null;
  if(!Array.isArray(manifest.files)||!manifest.files.length||manifest.files.some(f=>typeof f.path!=='string'||!policy.paths.includes(f.path)||f.path.startsWith('.github/')||f.path.startsWith('supabase/migrations/')||f.path.startsWith('config/brain-writer-approved-')||f.path==='supabase/migration-history.lock.json'||f.path.split('/').some(x=>!x||x==='.'||x==='..')||f.path.includes('\\')))return null;
  if(await github.verifyReviewedAncestor(grant.reviewedMainSha,checkoutSha)!==true)return null;
  const pr=await github.readReviewedPR(candidate.prNumber);
  if(!pr?.open||pr.number!==candidate.prNumber||pr.obligation!==candidate.obligation||pr.branch!==candidate.branch||pr.headSha!==candidate.head||pr.baseSha!==manifest.expectedBase||await github.readHead(candidate.branch)!==candidate.head||await github.readHead('main')!==checkoutSha)return null;
  const now=clock();if(!Number.isFinite(now)||!Number.isFinite(grant.validUntil)||grant.validUntil<=now)return null;
  return Object.freeze({...Object.fromEntries(keys.map(k=>[k,k==='main'?checkoutSha:grant[k]])),state:'AUTHORIZED',validUntil:grant.validUntil,receipt:createHash('sha256').update(JSON.stringify([checkoutSha,policyNative,manifestNative])).digest('hex')});
 };
}
