import { execFileSync } from 'node:child_process';
import { prepareReviewedUnion } from './reviewed-union.mjs';
import { publishReviewedUnion } from './reviewed-cas.mjs';
import { createNativeReviewedTransport } from './reviewed-native-cas.mjs';
import { consumeReviewedWriterHandoff } from './reviewed-writer-consumer.mjs';
import { createGitHubWriterAdapter, createSupabaseLeaseVerifier } from './writer-real-adapters.mjs';
import { resolveReviewedEpoch, verifyPreparedRecoveryCandidate } from './reviewed-epoch.mjs';
import { integrateHandoffAfterLease } from './writer-handoff-integration.mjs';
export async function runAuthorizedWriterHandoff({
 owner,repo,githubToken,authorizedPgQuery,manifest,approvedPaths,
 holder,expectedHead,expectedBase,expectedBranch,ttlSeconds=180,fetchImpl
}) {
 if(typeof authorizedPgQuery!=='function'||!holder||!manifest||!Array.isArray(approvedPaths))throw Error('AUTHORIZED_WRITER_CONTEXT_REQUIRED');
 if(!Number.isInteger(ttlSeconds)||ttlSeconds<1||ttlSeconds>300)throw Error('INVALID_LEASE_TTL');
 const github=createGitHubWriterAdapter({owner,repo,token:githubToken,fetchImpl});
 const current=await github.readPR(manifest.prNumber);
 if(!current.open||current.headSha!==expectedHead||current.baseSha!==expectedBase||current.branch!==expectedBranch)throw Error('WRITER_CANDIDATE_IDENTITY_DRIFT');
 if(await github.readHead('main')!==expectedBase)throw Error('MAIN_EPOCH_DRIFT');
 if(manifest.expectedHead!==expectedHead||manifest.expectedBase!==expectedBase||manifest.branch!==expectedBranch)throw Error('HANDOFF_IDENTITY_DRIFT');
 const leaseRows=await authorizedPgQuery('select token, valid_until from writer_control.acquire($1,$2,$3,$4,$5,$6)',
 [manifest.obligation,holder,expectedBranch,expectedHead,expectedBase,ttlSeconds]);
 const token=Number(leaseRows?.[0]?.token);
 if(!Number.isSafeInteger(token)||token<1)throw Error('ACQUIRE_NOT_CONFIRMED');
 const database=createSupabaseLeaseVerifier({query:authorizedPgQuery});
 try {
   return await integrateHandoffAfterLease({manifest,writer:{obligation:manifest.obligation,holder,token},github,database,approvedPaths});
 } finally {
   const rows=await authorizedPgQuery('select writer_control.release($1,$2,$3) as released',[manifest.obligation,holder,token]);
   if(rows?.[0]?.released!==true)throw Error('WRITER_LEASE_RELEASE_NOT_CONFIRMED');
 }
}

// Existing writer's native read-only preflight for reviewed v2. Does not acquire
// a lease or publish; a separate protected consumer must establish exact CAS.
export async function preflightReviewedWriterHandoff({
 owner,repo,githubToken,manifest,manifestBytes,policy,policyBytes,
 invocationSha,checkoutSha,fetchImpl
}){
 if(typeof policyBytes!=='string'||JSON.stringify(JSON.parse(policyBytes))!==JSON.stringify(policy))throw Error('POLICY_BYTES_MISMATCH');
 const github=createGitHubWriterAdapter({owner,repo,token:githubToken,fetchImpl});
 // Re-read immutable protected checkout bytes independently from the provider.
 const [nativeManifest,nativePolicy]=await Promise.all([
   github.readFile('config/brain-writer-approved-handoff.json',invocationSha),
   github.readFile('config/brain-writer-approved-paths.json',invocationSha)
 ]);
 if(nativeManifest!==manifestBytes||nativePolicy!==policyBytes)throw Error('PROTECTED_REVIEW_BYTES_MISMATCH');
 return resolveReviewedEpoch({manifest,manifestBytes,policy,invocationSha,checkoutSha,
   readMain:()=>github.readHead('main'),readPR:n=>github.readReviewedPR(n),
   readFile:(p,ref)=>github.readFile(p,ref),verifyAncestor:(a,b)=>github.verifyReviewedAncestor(a,b)});
}

// Existing writer's read-only recovery review. Deliberately excludes all
// lease acquisition, ref mutation, promotion, and approval operations.
// The result is evidence about source integrity, never execution authority.
export async function reviewPreparedRecovery({owner,repo,githubToken,expected,fetchImpl}={}){
 const github=createGitHubWriterAdapter({owner,repo,token:githubToken,fetchImpl});
 return verifyPreparedRecoveryCandidate({
   expected,readMain:()=>github.readHead('main'),
   readPR:n=>github.readReviewedPR(n),readCommit:s=>github.readCommit(s),
   readTree:s=>github.readTree(s),readFile:(p,s)=>github.readFile(p,s),
   verifyAncestor:(a,b)=>github.verifyReviewedAncestor(a,b)
 });
}

// Review candidate integration only: no production entrypoint or grant is added.
// A separately approved provider-enforced reservation adapter is still required.
export async function runReviewedWriterHandoff({
 owner,repo,githubToken,manifest,manifestBytes,policy,policyBytes,invocationSha,checkoutSha,
 cwd,holder,authorizedPgQuery,slot,ttlSeconds=120
}={}){
 const env=process.env;
 if(env.GITHUB_ACTIONS!=='true'||env.GITHUB_REPOSITORY!=='arthurprinsen-ai/Bedrijfsgeheugen'||
    env.GITHUB_REF!=='refs/heads/main'||env.GITHUB_EVENT_NAME!=='workflow_dispatch'||
    env.GITHUB_JOB!=='authorized-patch-handoff'||
    env.GITHUB_WORKFLOW_REF!=='arthurprinsen-ai/Bedrijfsgeheugen/.github/workflows/powerhouse-delivery-recovery-supervisor.yml@refs/heads/main'||
    env.GITHUB_SHA!==invocationSha||holder!=='github-actions:'+env.GITHUB_RUN_ID+':'+env.GITHUB_RUN_ATTEMPT)
   throw Error('REVIEWED_PROTECTED_JOB_REQUIRED');
 if(typeof slot?.readReservation!=='function'||typeof slot?.readPendingReservation!=='function')throw Error('REVIEWED_PROVIDER_SLOT_REQUIRED');
 if(typeof cwd!=='string'||!cwd||execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim()!==checkoutSha||checkoutSha!==invocationSha)throw Error('UNTRUSTED_EXECUTION_REVISION');
 const preflight=await preflightReviewedWriterHandoff({owner,repo,githubToken,manifest,manifestBytes,policy,policyBytes,invocationSha,checkoutSha});
 const github=createGitHubWriterAdapter({owner,repo,token:githubToken});
 const transport=createNativeReviewedTransport({cwd,github,githubToken});
 return consumeReviewedWriterHandoff({cwd,manifest,manifestBytes,preflight,github,slot,transport,authorizedPgQuery,holder,ttlSeconds,prepareUnion:prepareReviewedUnion,publishUnion:publishReviewedUnion});
}
