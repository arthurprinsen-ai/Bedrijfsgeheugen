// Public identity facts from #4661 comment 7892967623. Never an authorization.
import {createHash,createPublicKey,randomUUID,verify} from 'node:crypto';
import {executeReviewedV2} from './reviewed-execution.mjs';
import {observerScope} from './reviewed-observer.mjs';

export const installation=Object.freeze({
  appId:6315754,slug:'bedrijfsgeheugen-review-4661',installationId:195345752,
  botId:371556927,repositoryId:1303700955,accountId:236997948
});
const repository='arthurprinsen-ai/Bedrijfsgeheugen';
const hash=x=>createHash('sha256').update(x).digest('hex');
const denied='REVIEWED_V2_EXACT_CAS_CONSUMER_NOT_AUTHORIZED';
function need(condition){if(!condition)throw Error(denied)}
const exact=(actual,expected)=>Object.entries(expected).every(([k,v])=>v!==undefined&&actual?.[k]===v);
const ref=x=>typeof x==='string'&&x.trim().length>2;
function publicKey(encoded){
  // Canonical public SPKI only. Never accept private material or a key URL.
  need(typeof encoded==='string'&&/^[A-Za-z0-9+/]{59}=$/.test(encoded));
  const key=createPublicKey({key:Buffer.from(encoded,'base64'),type:'spki',format:'der'});
  need(key.asymmetricKeyType==='ed25519'&&key.export({type:'spki',format:'der'}).toString('base64')===encoded);
  return key;
}
export function verifyEnvelope(envelope,key,expected,now=Date.now()){
  const {bytes,signature}=envelope??{};
  need(typeof bytes==='string'&&typeof signature==='string'&&key?.type==='public'&&key.asymmetricKeyType==='ed25519'&&
    verify(null,Buffer.from(bytes),key,Buffer.from(signature,'base64')));
  const proof=JSON.parse(bytes);
  need(exact(proof,expected)&&Number.isSafeInteger(proof.issued)&&Number.isSafeInteger(proof.expires)&&
    proof.issued<=now&&now<proof.expires&&proof.expires-proof.issued<=60000);
  return proof;
}

export function checkedPolicy(proof,manifest,approved,issuer){
  const p=proof.policy;
  need(p&&exact(p.observer,installation)&&p.owner===proof.owner&&ref(p.owner)&&
    p.obligation===manifest.obligation&&p.manifestSha256===proof.manifestSha256&&
    p.patchOnly===true&&p.mergeAuthority===false&&p.productionAuthority===false&&
    p.writerEnvironment==='writer-patch-approval'&&p.writerAppId===15368&&
    p.observer.writerAppId===p.writerAppId&&p.observer.writerUserId===41898282&&
    ['app','human'].includes(p.observer.reviewMode)&&
    (p.observer.reviewMode!=='app'||p.observer.reviewerId===installation.botId));
  need(approved.contract==='brain-writer-approved-paths-v1'&&Array.isArray(approved.paths)&&approved.paths.length>0&&
    new Set(approved.paths).size===approved.paths.length&&Array.isArray(p.paths)&&
    JSON.stringify(p.paths)===JSON.stringify(approved.paths)&&Array.isArray(manifest.candidatePaths)&&
    JSON.stringify([...manifest.candidatePaths].sort())===JSON.stringify([...p.paths].sort()));
  const approverKey=publicKey(p.approverKey),providerKey=publicKey(p.providerKey);
  const reviewKey=publicKey(p.observer.reviewKey);
  const keys=[issuer,approverKey,providerKey,reviewKey];
  need(keys.every((k,i)=>keys.slice(i+1).every(other=>!k.equals(other))));
  const observer=Object.freeze({...p.observer,reviewKey});
  observerScope(observer,p,[providerKey,approverKey]);
  return Object.freeze({...p,paths:Object.freeze([...p.paths]),observer,approverKey,providerKey});
}

// The external reviewer performs authenticated GitHub GETs inside its own vault
// boundary. Only public request tuples and signed projections cross this channel.
export async function protectedInputs({bootstrap,manifestBytes,policyBytes,holder,main,actor,request}){
  need(ref(bootstrap));
  const cfg=JSON.parse(bootstrap);
  need(ref(cfg.owner)&&typeof cfg.origin==='string'&&/^https:\/\/[a-z0-9.-]+$/.test(cfg.origin)&&
    new URL(cfg.origin).origin===cfg.origin);
  const issuer=publicKey(cfg.policyKey);
  const m=JSON.parse(manifestBytes);
  need(m.contract==='brain-writer-patch-handoff-v2'&&/^[a-f0-9]{40}$/.test(main)&&
    /^github-actions:\d+:\d+$/.test(holder)&&/^[1-9]\d*$/.test(actor)&&ref(m.obligation));
  const scope=Object.freeze({repository,owner:cfg.owner,holder,actor,main,branch:m.branch,prNumber:m.prNumber,
    head:m.expectedHead,base:m.expectedBase,obligation:m.obligation,
    manifestSha256:hash(manifestBytes),pathPolicySha256:hash(policyBytes)});
  // No caller-selected endpoint, authorization header, GitHub token, SQL or patch bytes.
  const call=request??(async(kind,payload)=>{
    const response=await fetch(cfg.origin+'/reviewed-v2/'+kind,{method:'POST',redirect:'error',
      credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000),
      headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    need(response.status===200&&!response.redirected);
    try{return await response.json()}catch{throw Error(denied)}
  });
  const challenge={...scope,purpose:'reviewed-v2-policy',challenge:randomUUID()};
  const proof=verifyEnvelope(await call('policy',{...challenge}),issuer,challenge);
  const policy=checkedPolicy(proof,m,JSON.parse(policyBytes),issuer);
  const binding={...scope,policyChallenge:challenge.challenge,policyDigest:hash(JSON.stringify(proof.policy))};
  const guard=()=>need(Date.now()<proof.expires);
  async function read(client,path){
    guard();
    const expected={...binding,purpose:'reviewed-v2-github-read',challenge:randomUUID(),
      ...installation,client,path,method:'GET'};
    const receipt=verifyEnvelope(await call('identity',{...expected}),policy.observer.reviewKey,expected);
    need(receipt.status===200&&receipt.complete===true&&receipt.result);
    if(path==='/app'){
      const app=receipt.result;
      need(app.owner?.id===installation.accountId&&Array.isArray(app.events)&&!app.events.length&&
        receipt.privateApp===true&&receipt.webhookDisabled===true);
    }
    guard();
    return receipt.result;
  }
  const observerHost=Object.freeze({
    appGet:path=>read('app',path),
    installationGet:(id,path)=>{need(id===installation.installationId);return read('installation',path)},
    readAssessment:expected=>{guard();return call('assessment',{...binding,...expected})}
  });
  const admissionScope={...binding,...observerScope(policy.observer,policy,
    [policy.providerKey,policy.approverKey]),purpose:'reviewed-v2-prewrite'};
  const admission=await call('admission',{...admissionScope});
  const a=verifyEnvelope(admission,policy.approverKey,admissionScope);
  requireIndependentReviews(a,policy,cfg.owner,actor,holder);
  guard();
  return {policy,observerHost,admission,guard,readProviderReceipt:input=>{
    guard();return call('provider',{...binding,...input});
  }};
}

export async function runProtectedPatch({manifestBytes,policyBytes,githubToken,authorizedPgQuery}){
  const env=process.env;
  need(env.GITHUB_JOB==='authorized-patch-handoff'&&env.GITHUB_REPOSITORY===repository&&
    env.GITHUB_REF==='refs/heads/main'&&env.GITHUB_EVENT_NAME==='workflow_dispatch'&&
    env.GITHUB_ACTIONS==='true'&&env.GITHUB_WORKFLOW_REF===repository+
    '/.github/workflows/powerhouse-delivery-recovery-supervisor.yml@refs/heads/main'&&
    env.WRITER_HOLDER==='github-actions:'+env.GITHUB_RUN_ID+':'+env.GITHUB_RUN_ATTEMPT);
  need(env.GITHUB_WORKFLOW_SHA===env.GITHUB_SHA&&env.GITHUB_REPOSITORY_ID===String(installation.repositoryId)&&
    env.GITHUB_REPOSITORY_OWNER_ID===String(installation.accountId));
  const holder=env.WRITER_HOLDER;
  const inputs=await protectedInputs({manifestBytes,policyBytes,main:env.GITHUB_SHA,holder,
    bootstrap:env.REVIEWED_V2_PUBLIC_TRUST,actor:env.GITHUB_ACTOR_ID});
  return executeReviewedV2({...inputs,cwd:process.cwd(),manifestBytes,policyBytes,holder,githubToken,
    authorizedPgQuery});
}

export function requireIndependentReviews(a,policy,owner,actor,holder){
  const disallowed=[Number(actor),installation.botId,policy.observer.writerUserId];
  need([a.approverId,a.securityReviewerId,a.environmentReviewerId].every(id=>
    Number.isSafeInteger(id)&&id>0&&!disallowed.includes(id)));
  need(ref(a.approver)&&a.approver!==owner&&a.approver!==holder&&a.approver!==actor&&
    a.approverId!==policy.observer.reviewerId&&a.approver!==installation.slug+'[bot]'&&
    ref(a.securityReviewRef)&&ref(a.environmentApprovalRef)&&a.securityReviewRef!==a.environmentApprovalRef&&
    a.environment==='writer-patch-approval'&&a.independentApprovalVerified===true&&
    a.securityReviewVerified===true&&a.protectedApprovalVerified===true);
}
