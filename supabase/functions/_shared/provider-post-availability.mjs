// A post the provider no longer has is a different fact from a post whose
// numbers could not be read. The first never gets a number; the second is a
// failure to repair. Neither may become zero.
export const LEGACY_IDENTITY_DAYS=30;

export function isLinkedInPostNotFound(error){
  const message=String(error?.message||error||'');
  return /^LINKEDIN_LIST_REACTIONS:/.test(message)
    &&/entity not found|does not exist/i.test(message);
}

/** LinkedIn answers "not found or no access". Only a successful read of another
 * post in the same run, with the same account, rules out lost access. */
export function classifyMissingPosts({candidates=[],observed=0}={}){
  return observed>0
    ?{notFound:[...candidates],failures:[]}
    :{notFound:[],failures:candidates.map(()=>'LINKEDIN_POST_NOT_FOUND_ACCESS_UNPROVEN')};
}

/** Old Buffer-era rows have no native id, so their identity can never be proven.
 * They stay visible and unattached. A recent collision remains a failure. */
export function isUnresolvableLegacyIdentity({error,publishedAt,now=Date.now()}={}){
  const time=Date.parse(String(publishedAt||''));
  return String(error?.message||'')==='IG_LEGACY_ALIAS_NATIVE_PROOF_REQUIRED'
    &&Number.isFinite(time)&&now-time>LEGACY_IDENTITY_DAYS*86400000;
}

/** An overdue measurement of a post that no longer exists cannot be repaired by
 * another poll. It keeps its own stage and is never recorded as measured. */
export function settleMissingPostHandoffs(handoff,notFound=[]){
  if(!Array.isArray(handoff?.results)||!notFound.length)return handoff;
  const gone=new Set(notFound);
  let settled=0;
  const results=handoff.results.map(stage=>{
    if(stage.stage!=='PROVIDER_MEASUREMENT_HANDOFF_OVERDUE'||!gone.has(stage.external_id))return stage;
    settled++;
    return {...stage,stage:'PROVIDER_POST_NOT_FOUND'};
  });
  return {...handoff,results,overdue_count:Math.max(0,(handoff.overdue_count||0)-settled),
    provider_post_not_found_count:settled};
}
