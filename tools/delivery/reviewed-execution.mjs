import {observerScope,verifyObserver} from './reviewed-observer.mjs';
import {execFileSync} from 'node:child_process';
import {createGitHubWriterAdapter} from './writer-real-adapters.mjs';
import {preflightReviewedWriterHandoff} from './writer-authorized-runner.mjs';
import {reserve,loadIntent} from './reviewed-statements.mjs';
// Protected host only. No CLI, workflow input, caller-supplied success status or fallback key.
import {createHash,verify,randomUUID} from 'node:crypto';
import {consumeReviewedWriterHandoff} from './reviewed-writer-consumer.mjs';
import {prepareReviewedUnion} from './reviewed-union.mjs';
import {publishReviewedUnion,recoverReviewedPrewrite} from './reviewed-cas.mjs';
import {createNativeReviewedTransport} from './reviewed-native-cas.mjs';
const repository='arthurprinsen-ai/Bedrijfsgeheugen';
const hash=s=>createHash('sha256').update(s).digest('hex');
const positive=n=>Number.isSafeInteger(n)&&n>0;
function requireProof(ok,code){if(!ok)throw Error(code)}

// Separate from writer credentials. Key and owner must come from protected
// configuration outside the candidate. A signature never substitutes for the live fence.
export function checkAdmission({bytes,signature,key,expected,now=Date.now()}){
 requireProof(key?.type==='public'&&key.asymmetricKeyType==='ed25519'&&typeof bytes==='string'&&
   verify(null,Buffer.from(bytes),key,Buffer.from(signature,'base64')),'ADMISSION_SIGNATURE');
 const a=JSON.parse(bytes);
 requireProof(a.purpose==='reviewed-v2-prewrite'&&a.repository===repository&&
   a.approver&&a.approver!==expected.owner&&a.approver!==expected.holder&&
   Object.entries(expected).every(([k,v])=>v!==undefined&&a[k]===v),'ADMISSION_SCOPE');
 requireProof(positive(a.issued)&&positive(a.expires)&&a.issued<=now&&now<a.expires&&
   a.expires-a.issued<=300000,'ADMISSION_EXPIRED');
 return hash(bytes);
}

export async function executeReviewedV2({cwd,manifestBytes,policyBytes,holder,githubToken,
 authorizedPgQuery,readProviderReceipt,observerHost,policy,admission,guard}){
 const m=JSON.parse(manifestBytes);
 requireProof(policy?.owner&&policy.obligation===m.obligation&&policy.manifestSha256===hash(manifestBytes)&&
   Array.isArray(policy.paths)&&policy.paths.length>0&&Array.isArray(m.candidatePaths)&&
   JSON.stringify([...policy.paths].sort())===JSON.stringify([...m.candidatePaths].sort()),'PROTECTED_POLICY_REQUIRED');
 requireProof(typeof guard==='function','PROTECTED_POLICY_REQUIRED');
 guard();
 const env=process.env;
 requireProof(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY===repository&&
   env.GITHUB_REF==='refs/heads/main'&&env.GITHUB_EVENT_NAME==='workflow_dispatch'&&
   env.GITHUB_JOB==='authorized-patch-handoff'&&
   env.GITHUB_WORKFLOW_REF===repository+'/.github/workflows/powerhouse-delivery-recovery-supervisor.yml@refs/heads/main'&&
   holder==='github-actions:'+env.GITHUB_RUN_ID+':'+env.GITHUB_RUN_ATTEMPT,'REVIEWED_PROTECTED_JOB_REQUIRED');
 const checkoutSha=execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim();
 requireProof(checkoutSha===env.GITHUB_SHA,'UNTRUSTED_EXECUTION_REVISION');
 const approved=JSON.parse(policyBytes);
 requireProof(JSON.stringify(approved.paths)===JSON.stringify(policy.paths),'PATH_POLICY_DRIFT');
 const [owner,repo]=repository.split('/');
 const proof=await preflightReviewedWriterHandoff({owner,repo,githubToken,manifest:m,manifestBytes,
   policy:approved,policyBytes,invocationSha:env.GITHUB_SHA,checkoutSha});
 const github=createGitHubWriterAdapter({owner,repo,token:githubToken});
 const expected=Object.freeze({...observerScope(policy.observer,policy,[policy.providerKey,policy.approverKey]),owner:policy.owner,holder,obligation:m.obligation,branch:m.branch,
   head:m.expectedHead,base:m.expectedBase,main:proof.executionMainSha,prNumber:m.prNumber,
   manifestSha256:hash(manifestBytes)});
 requireProof(positive(Number(env.GITHUB_ACTOR_ID))&&expected.reviewerId!==Number(env.GITHUB_ACTOR_ID)&&
   expected.reviewerId!==Number(env.GITHUB_REPOSITORY_OWNER_ID),'INDEPENDENT_REVIEW_REQUIRED');
 const signed={bytes:admission.bytes,signature:admission.signature,key:policy.approverKey,expected};
 const digest=checkAdmission(signed);
 requireProof(!policy.providerKey.equals(policy.approverKey),'SEPARATE_PROVIDER_KEY_REQUIRED');
 const provider=createReceiptReader(policy.providerKey,readProviderReceipt);
 const live=async()=>{
   await verifyObserver(expected,observerHost,policy.observer.reviewKey);
   const r=await provider.readAdmission(expected,digest);
   requireProof(r?.repository===repository&&r.appId===5916428&&r.exclusiveWriterVerified===true&&
     r.nativeBypassDenied===true&&r.providerEnforced===true&&r.activeGrantCount===0&&
     r.approvalsVerified===true&&r.admissionDigest===digest&&r.mutationAuthority===true&&
     Object.entries(expected).every(([k,v])=>r[k]===v),'PROVIDER_ADMISSION_UNPROVEN');
   checkAdmission(signed);
   guard();
 };
 const transport=createNativeReviewedTransport({cwd,github,githubToken});
 let generation,revision;
 const read=async (intent,pending)=>{
   const receipt=await (pending?provider.readPendingReservation(intent):provider.readReservation(intent));
   await live();
   requireProof(receipt?.generation===generation&&receipt.revision===revision+Number(pending)&&
     receipt.admissionDigest===digest,'RESERVATION_CHANGED');
   return receipt;
 };
 const slot={readReservation:i=>read(i,false),readPendingReservation:i=>read(i,true)};
 return consumeReviewedWriterHandoff({cwd,manifest:m,manifestBytes,preflight:proof,holder,github,
   authorizedPgQuery,slot,transport,prepareUnion:prepareReviewedUnion,
   publishUnion:async args=>{
     await live();
     const rows=await authorizedPgQuery(reserve,[repository,holder,m.prNumber,m.expectedHead,
       expected.main,expected.manifestSha256,120,digest]);
     generation=Number(rows?.[0]?.generation);revision=Number(rows?.[0]?.revision);
     requireProof(rows?.length===1&&positive(generation)&&positive(revision),'RESERVATION_UNCERTAIN');
     const pushExact=async request=>{
       await read({ ...expected,generation,revision:revision+1,commit:args.prepared.commit,
         tree:args.prepared.tree,intentDigest:request.intentDigest,repository,state:'prewrite_pending'},true)
         .then(r=>requireProof(r.state==='EXCLUSIVE_PREWRITE_PENDING'&&r.intentDigest===request.intentDigest&&
           r.mutationAuthority===true&&r.providerEnforced===true&&r.appId===5916428&&
           r.activeGrantCount===0&&r.nativeBypassDenied===true,'PENDING_CHANGED'));
       guard();
       return transport.pushExact(request);
     };
     return publishReviewedUnion({...args,transport:{...transport,pushExact}});
   }});
}

// Reload durable intent even if the runner died before seeing the prepare reply.
export async function reconcileReviewedV2({authorizedPgQuery,github}){
 const rows=await authorizedPgQuery(loadIntent,[repository]);
 if(rows?.length!==1)return {state:'OWNER_RECONCILIATION_REQUIRED',retryAuthorized:false,mutationAuthority:false};
 const i=rows[0];
 return recoverReviewedPrewrite({authorizedPgQuery,github,intent:{...i,prNumber:Number(i.prNumber),
   generation:Number(i.generation),revision:Number(i.revision)}});
}
// Challenge-response over the original provider channel. A recorded proof
// cannot be reused for a second read, even during the same Actions attempt.
export function createReceiptReader(key,read){
 async function request(kind,expected){
   const challenge=randomUUID(),started=Date.now();
   const {bytes,signature}=await read({challenge,kind,expected:{...expected}});
   requireProof(key?.type==='public'&&key.asymmetricKeyType==='ed25519'&&
     verify(null,Buffer.from(bytes),key,Buffer.from(signature,'base64')),'PROVIDER_SIGNATURE');
   const r=JSON.parse(bytes);
   requireProof(r.challenge===challenge&&r.kind===kind&&r.repository===repository&&
     Date.now()-started<10000&&positive(r.expires)&&Date.now()<r.expires&&r.expires<=started+30000&&
     Object.entries(expected).every(([k,v])=>r[k]===v),'PROVIDER_RECEIPT_DRIFT');
   return r;
 }
 return {
   readAdmission:(e,admissionDigest)=>request('admission',{...e,admissionDigest}),
   readReservation:e=>request('reserved',e),
   readPendingReservation:({state,...e})=>{
     requireProof(state==='prewrite_pending','PENDING_REQUIRED');
     return request('pending',e);
   }
 };
}
