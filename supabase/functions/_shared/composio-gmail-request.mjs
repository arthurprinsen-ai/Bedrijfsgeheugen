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
