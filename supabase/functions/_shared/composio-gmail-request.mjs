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
