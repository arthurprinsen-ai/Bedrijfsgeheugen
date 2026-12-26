// Composio v3.1 tool execution identifies a connection by BOTH its id and its owning user.
const clean=v=>String(v??'').trim();

export function gmailAccountIdentity(account){
  const id=clean(account?.id||account?.connected_account_id);
  const userId=clean(account?.user_id||account?.entity_id);
  if(!id||!userId)throw new Error('GMAIL_ACCOUNT_IDENTITY_INCOMPLETE');
  return {id,userId};
}

export function gmailExecuteBody(identity,args){
  return {connected_account_id:identity.id,user_id:identity.userId,version:'latest',arguments:args};
}

// Only a bare provider code is safe to log; messages can contain addresses or queries.
export function gmailErrorCode(body){
  const code=clean(body?.error?.slug??body?.error?.code);
  return /^[A-Za-z0-9_.-]{1,80}$/.test(code)?code:'';
}

// Source freshness for the registered 'gmail' evidence source (max age 6 hours).
export const GMAIL_SOURCE_PROBE=Object.freeze({user_id:'me',query:'in:sent newer_than:30d',max_results:1,include_payload:false,include_spam_trash:false,verbose:false});
export function gmailSourceReadDue(at){return at.getUTCHours()%2===0;}
export function gmailSourceObservation(at,readType){
  const hour=at.toISOString().slice(0,13);
  return {
    p_source_key:'gmail',p_dedupe_key:'gmail-provider-readback:reply-loop:'+hour,p_external_event_id:'gmail-reply-loop-readback',
    p_observed_at:at.toISOString(),
    p_evidence:{contract:'powerhouse-gmail-provider-readback-v1',provider:'gmail',tool:'GMAIL_FETCH_EMAILS',read_type:readType,
      provider_readback:true,pii_persisted:false,message_content_copied:false,
      truth_boundary:'Authenticated Gmail read succeeded. Source reachability only; no delivery, reply, lead or revenue is inferred.'}
  };
}
