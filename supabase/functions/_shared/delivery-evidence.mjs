// Independent readback for the evidence sources `github-delivery` and `netlify-production`.
// Facts only: incomplete or contradictory data throws and leaves no observation, so the source goes stale.
const REPO='arthurprinsen-ai/Bedrijfsgeheugen';
const SITE='https://www.bedrijfsgeheugen.nl';
const NETLIFY_SITE='bedrijfsgeheugen';
const SHA=/^[0-9a-f]{40}$/;
const DEPLOY_ID=/^[0-9a-f]{24}$/;
const TIMEOUT_MS=15000;

const fail=code=>{throw new Error(code);};
const hourSlot=now=>now.toISOString().slice(0,13);

async function read(fetchImpl,url,headers={}){
  const response=await fetchImpl(url,{headers:{'user-agent':'bedrijfsgeheugen-delivery-evidence','cache-control':'no-cache',...headers},signal:AbortSignal.timeout(TIMEOUT_MS)});
  if(response.status!==200) fail(`HTTP_${response.status}`);
  return response;
}
const github=async(fetchImpl,path)=>(await read(fetchImpl,`https://api.github.com/repos/${REPO}${path}`,{accept:'application/vnd.github+json'})).json();

export async function readGithubDelivery({fetchImpl=fetch,now=new Date()}={}){
  const branch=await github(fetchImpl,'/branches/main');
  const sha=branch?.commit?.sha;
  if(!SHA.test(sha||'')) fail('MAIN_SHA_MISSING');
  const required=branch?.protection?.required_status_checks?.checks||[];
  if(branch?.protected!==true||!required.length) fail('MAIN_PROTECTION_NOT_READABLE');

  const pulls=await github(fetchImpl,`/commits/${sha}/pulls`);
  const pr=(pulls||[]).find(p=>p?.merged_at&&p?.merge_commit_sha===sha&&p?.base?.ref==='main');
  if(!pr) fail('MAIN_COMMIT_WITHOUT_MERGED_PR');
  if(!SHA.test(pr?.head?.sha||'')) fail('PR_HEAD_MISSING');

  const runs=(await github(fetchImpl,`/commits/${pr.head.sha}/check-runs?per_page=100`))?.check_runs||[];
  const checks={};
  for(const {context,app_id:appId} of required){
    const latest=runs.filter(r=>r?.name===context&&(!(appId>0)||r?.app?.id===appId))
      .sort((a,b)=>String(b.started_at).localeCompare(String(a.started_at))||b.id-a.id)[0];
    if(latest?.status!=='completed'||latest?.conclusion!=='success') fail(`REQUIRED_CHECK_NOT_GREEN:${context}`);
    checks[context]={run_id:latest.id,conclusion:latest.conclusion,completed_at:latest.completed_at};
  }
  return {
    source_key:'github-delivery',external_event_id:sha,dedupe_key:`github-delivery:${sha}:${hourSlot(now)}`,
    evidence:{contract:'protected-main-exact-sha-readback-v1',repository:REPO,merge_sha:sha,pr:pr.number,pr_url:pr.html_url,
      head_sha:pr.head.sha,merged_at:pr.merged_at,required_checks:checks,manual_readback:false,production_activation_proven:false},
  };
}

export async function readNetlifyProduction({fetchImpl=fetch,now=new Date()}={}){
  const nonce=now.getTime();
  const live=await (await read(fetchImpl,`${SITE}/release.json?bg_evidence=${nonce}`)).json();
  const {commit_ref:commit,deploy_id:deployId,context}=live||{};
  if(context!=='production') fail('LIVE_CONTEXT_NOT_PRODUCTION');
  if(!SHA.test(commit||'')||!DEPLOY_ID.test(deployId||'')) fail('LIVE_RELEASE_IDENTITY_MISSING');

  // The permanent deploy address is a second witness: it cannot follow a later release.
  const immutable=await (await read(fetchImpl,`https://${deployId}--${NETLIFY_SITE}.netlify.app/release.json`)).json();
  if(immutable?.commit_ref!==commit||immutable?.deploy_id!==deployId) fail('IMMUTABLE_DEPLOY_MISMATCH');
  const home=await (await read(fetchImpl,`${SITE}/?bg_evidence=${nonce}`)).text();
  const title=home.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();
  if(!title) fail('LIVE_HOMEPAGE_INCOMPLETE');

  const compare=await github(fetchImpl,`/compare/${commit}...main?per_page=1`);
  if(!['identical','ahead'].includes(compare?.status)) fail('LIVE_COMMIT_NOT_ON_MAIN');
  return {
    source_key:'netlify-production',external_event_id:deployId,dedupe_key:`netlify-production:${deployId}:${hourSlot(now)}`,
    evidence:{contract:'exact-netlify-deploy-readback-v1',deploy_id:deployId,commit_ref:commit,context,public_alias:`${SITE}/`,public_title:title,
      public_alias_readback:true,immutable_deploy_readback:true,manual_readback:false,
      // Changes without site impact do not deploy, so being behind main is recorded, not judged.
      latest_main_parity_proven:compare.status==='identical',main_commits_not_live:compare.ahead_by},
  };
}

export async function recordDeliveryEvidence({fetchImpl=fetch,rpc,now=()=>new Date()}){
  const results={};
  for(const [key,readSource] of [['github-delivery',readGithubDelivery],['netlify-production',readNetlifyProduction]]){
    try{
      const observed=now();
      const o=await readSource({fetchImpl,now:observed});
      const {error}=await rpc('powerhouse_record_source_observation_v1',{
        p_source_key:o.source_key,p_dedupe_key:o.dedupe_key,p_external_event_id:o.external_event_id,p_observed_at:observed.toISOString(),p_evidence:o.evidence,
      });
      if(error) fail('OBSERVATION_WRITE_FAILED');
      results[key]={recorded:true,external_event_id:o.external_event_id};
    }catch(error){
      results[key]={recorded:false,error:error instanceof Error?error.message:'READBACK_FAILED'};
    }
  }
  return results;
}
