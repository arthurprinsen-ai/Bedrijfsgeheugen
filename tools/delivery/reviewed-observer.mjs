import {verify,randomUUID,createHash} from 'node:crypto';
// The protected observer host owns both authenticated GET clients. Never pass
// an App key, installation credential or writer token through the handoff.
const repo='arthurprinsen-ai/Bedrijfsgeheugen';
const root='/repos/'+repo;
const required=['test','hygiene / admission','CodeQL javascript-typescript','CodeQL python'];
const positive=n=>Number.isSafeInteger(n)&&n>0;
function need(ok){if(!ok)throw Error('INDEPENDENT_OBSERVER_UNPROVEN')}
export function observerScope(p,scope,keys=[]){
  const reviewMode=p?.reviewMode??'human';
  need(['human','app'].includes(reviewMode));
  let reviewKeyDigest;
  if(reviewMode==='app'){
    const k=p.reviewKey;
    need(p.humanRequired===false&&p.allowAppReview===true&&
      scope?.obligation&&/^[a-f0-9]{64}$/.test(scope.manifestSha256)&&
      p.obligation===scope.obligation&&p.manifestSha256===scope.manifestSha256&&
      k?.type==='public'&&k.asymmetricKeyType==='ed25519'&&keys.length===2&&
      keys.every(other=>other?.type==='public'&&!k.equals(other)));
    reviewKeyDigest=createHash('sha256').update(k.export({type:'spki',format:'der'})).digest('hex');
    need(reviewKeyDigest===p.reviewKeyDigest);
  }
  need(positive(p?.appId)&&positive(p.installationId)&&positive(p.writerAppId)&&
    positive(p.reviewerId)&&p.reviewerId!==236997948&&positive(p.writerUserId)&&p.reviewerId!==p.writerUserId&&
    ![5916428,15368,p.writerAppId].includes(p.appId)&&
    typeof p.slug==='string'&&/^[a-z0-9-]+$/.test(p.slug));
  return Object.freeze({reviewMode,...(p.botId?{observerBotId:p.botId}:{}),...(reviewKeyDigest?{reviewKeyDigest}:{}),observerAppId:p.appId,observerSlug:p.slug,observerInstallation:p.installationId,
    writerAppId:p.writerAppId,writerUserId:p.writerUserId,reviewerId:p.reviewerId});
}
const narrow=p=>p&&Object.keys(p).length===4&&
  ['metadata','contents','pull_requests','checks'].every(k=>p[k]==='read');
const same=r=>r?.id===1303700955&&r.full_name===repo&&r.owner?.id===236997948;

export async function verifyObserver(e,host,reviewKey){
  need(host&&positive(e.prNumber)&&[e.head,e.main].every(x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)));
  const app=await host.appGet('/app');
  const i=await host.appGet(root+'/installation');
  need(app.id===e.observerAppId&&app.slug===e.observerSlug&&narrow(app.permissions)&&
    i.id===e.observerInstallation&&i.app_id===app.id&&i.account.id===236997948&&
    i.repository_selection==='selected'&&i.suspended_at===null&&narrow(i.permissions));
  const read=path=>host.installationGet(i.id,path);
  const repos=await read('/installation/repositories');
  need(repos.total_count===1&&repos.repositories.length===1&&same(repos.repositories[0]));
  if(e.observerBotId){
    const login=e.observerSlug+'[bot]';
    const bot=await read('/users/'+encodeURIComponent(login));
    need(bot.type==='Bot'&&bot.login===login&&bot.id===e.observerBotId&&bot.id!==e.writerUserId);
  }
  const path=root+'/pulls/'+e.prNumber;
  async function current(){
    const pr=await read(path);
    need(pr.number===e.prNumber&&pr.state==='open'&&pr.draft===false&&same(pr.head.repo)&&same(pr.base.repo)&&
      pr.head.sha===e.head&&pr.head.ref===e.branch&&pr.base.ref==='main'&&pr.base.sha===e.main&&
      positive(pr.user.id)&&pr.user.id!==e.reviewerId&&pr.user.id!==e.observerBotId&&
      (await read(root+'/git/ref/heads/main')).object.sha===e.main);
  }
  await current();
  const reviews=await read(path+'/reviews?per_page=100');
  need(Array.isArray(reviews)&&reviews.length<100&&!reviews.some(r=>r.state==='CHANGES_REQUESTED'));
  const last=reviews.filter(r=>r.user?.id===e.reviewerId).at(-1);
  if(e.reviewMode==='app'){
    need(!last&&reviewKey?.type==='public'&&reviewKey.asymmetricKeyType==='ed25519'&&
      createHash('sha256').update(reviewKey.export({type:'spki',format:'der'})).digest('hex')===e.reviewKeyDigest);
    const login=e.observerSlug+'[bot]';
    if(!e.observerBotId){
      const bot=await read('/users/'+encodeURIComponent(login));
      need(bot.type==='Bot'&&bot.login===login&&bot.id===e.reviewerId);
    }else need(e.observerBotId===e.reviewerId);
    need(![e.owner,e.holder].includes(login));
    // Detached assessment only. This read-only App cannot submit a GitHub approval.
    const expected={...e,repository:repo,purpose:'reviewed-v2-app-assessment',challenge:randomUUID()};
    const {bytes,signature}=await host.readAssessment({...expected});
    need(typeof bytes==='string'&&verify(null,Buffer.from(bytes),reviewKey,Buffer.from(signature,'base64')));
    const proof=JSON.parse(bytes),now=Date.now();
    need(proof.decision==='APPROVED'&&positive(proof.issued)&&positive(proof.expires)&&
      proof.issued<=now&&now<proof.expires&&proof.expires-proof.issued<=60000&&
      Object.entries(expected).every(([k,v])=>v!==undefined&&proof[k]===v));
  }else{
    need(e.reviewMode==='human'&&last?.state==='APPROVED'&&last.commit_id===e.head&&last.user.type==='User'&&
      ![e.owner,e.holder].includes(last.user.login));
  }
  const runs=await read(root+'/commits/'+e.head+'/check-runs?filter=latest&per_page=100');
  need(Array.isArray(runs.check_runs)&&runs.total_count===runs.check_runs.length&&runs.total_count<100);
  for(const name of required){
    const hits=runs.check_runs.filter(r=>r.name===name);
    const r=hits[0];
    need(hits.length===1&&r.app?.id===15368&&r.head_sha===e.head&&
      r.status==='completed'&&r.conclusion==='success');
  }
  await current();
}

// Registration template only. Authenticate outside this repository.
export const registration=Object.freeze({
  public:false,repository:repo,events:Object.freeze([]),webhook:false,
  permissions:Object.freeze({metadata:'read',checks:'read',pull_requests:'read',contents:'read'}),
  appId:null,installationId:null,slug:null,writerAppId:null,writerUserId:null,reviewerId:null
});

export function githubObserverHost(appFetch,installationFetch,readAssessment){
  async function get(client,path){
    const res=await client('https://api.github.com'+path,{
      method:'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),
      headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}
    });
    need(res.status===200&&!res.redirected&&!res.headers.get('link'));
    return res.json();
  }
  return Object.freeze({
    readAssessment,
    appGet:path=>get(appFetch,path),
    installationGet:(id,path)=>get((url,opts)=>installationFetch(id,url,opts),path)
  });
}
