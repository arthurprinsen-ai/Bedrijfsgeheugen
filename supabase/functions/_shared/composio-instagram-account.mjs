// Finds the connected accounts to inspect for Instagram and decides when a claim
// that failed before any write may continue. The exact username is still proven
// by the publisher; nothing here approves an account or sends a post.
const clean=v=>String(v??'').trim();
const entry=item=>({accountId:clean(item?.id||item?.connected_account_id),userId:clean(item?.user_id),alias:clean(item?.alias),isDefault:item?.is_default===true});

export function composioErrorText(body){
  const error=body?.error;
  if(error&&typeof error==='object')return clean(error.message||error.slug||JSON.stringify(error));
  return clean(error||body?.message||body?.data?.message||JSON.stringify(body));
}

// Composio refuses a tool call without the user_id that owns the connection.
// A configured ID that does not exist for this API key is not an identity: discover instead.
export async function readInstagramAccountCandidates({apiKey,explicitId='',base,fetchImpl=fetch}){
  const get=async path=>{
    const response=await fetchImpl(base+path,{headers:{'x-api-key':apiKey}});
    return {response,body:await response.json().catch(()=>({}))};
  };
  let configuredAccountMissing=false;
  if(clean(explicitId)){
    const {response,body}=await get('/connected_accounts/'+encodeURIComponent(clean(explicitId)));
    if(response.ok){
      const account=entry(body?.data?.id?body.data:body);
      if(clean((body?.data?.id?body.data:body)?.status).toUpperCase()!=='ACTIVE'||!account.accountId||!account.userId)throw new Error('COMPOSIO_INSTAGRAM_CONNECTION_REQUIRED');
      return {candidates:[account],configuredAccountMissing};
    }
    if(response.status!==404)throw new Error(`COMPOSIO_INSTAGRAM_ACCOUNT_READ_${response.status}`);
    configuredAccountMissing=true;
  }
  const {response,body}=await get('/connected_accounts?toolkit_slugs=instagram&statuses=ACTIVE&limit=50');
  if(!response.ok)throw new Error(`COMPOSIO_INSTAGRAM_ACCOUNT_DISCOVERY_${response.status}`);
  const items=[body?.items,body?.data?.items,body?.data].find(Array.isArray)||[];
  const candidates=items.filter(x=>clean(x?.status).toUpperCase()==='ACTIVE'&&x?.is_disabled!==true).map(entry).filter(x=>x.accountId&&x.userId);
  if(!candidates.length)throw new Error('COMPOSIO_INSTAGRAM_CONNECTION_REQUIRED');
  return {candidates,configuredAccountMissing};
}

// Reading the account sends nothing. Such a failure may continue on the same claim,
// but only with proof that no publish right was used and no post can exist.
export function planInstagramReadFailureResume({runDate,currentDate,decision=null,obligation=null,capabilities=null}={}){
  const no=reason=>({eligible:false,reason});
  if(!runDate||runDate!==currentDate)return no('SAME_DAY_ONLY');
  if(clean(decision?.channel)!=='instagram_company'||clean(decision?.decision)!=='publish'||clean(decision?.state)!=='failed'
    ||!/^COMPOSIO_INSTAGRAM_(GET_USER_INFO|ACCOUNT_READ|ACCOUNT_DISCOVERY)_/.test(clean(decision?.delivery_evidence?.error)))return no('NOT_FAILED_ON_ACCOUNT_READ');
  const d=decision.delivery_evidence||{},e=obligation?.evidence||{};
  if(clean(decision.delivery_ref)||clean(obligation?.external_id)||obligation?.published_at||obligation?.live_proven_at
    ||[d,e].some(x=>x.possible_provider_side_effect===true||x.republish_forbidden===true||x.provider_create_success===true||clean(x.provider_post_id)))return no('PROVIDER_EFFECT_POSSIBLE');
  if(!Array.isArray(capabilities)||!capabilities.length||capabilities.some(x=>x?.consumed_at))return no('PUBLISH_RIGHT_USED_OR_UNKNOWN');
  return {eligible:true,reason:'ACCOUNT_READ_FAILED_BEFORE_ANY_WRITE'};
}
