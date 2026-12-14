// Legacy cleanup has no authority to retire a governed obligation or writer.
// Any such marker (including malformed/partial lease metadata) is a DEFER.
const sha=/^[a-f0-9]{40}$/;
const controlled=/^[ \t]*(?:Obligation-ID|Writer-Lease(?:-[^:\r\n]*)?|Regulatory-Candidate-Type)[ \t]*:/mi;
export function mayCloseLegacyDebris(pr){
  if(!pr||pr.state!=='open'||pr.merged===true||!Number.isSafeInteger(pr.number)||pr.number<1||
    typeof pr.head?.ref!=='string'||!pr.head.ref||!sha.test(pr.head?.sha||'')||
    pr.base?.ref!=='main'||typeof pr.title!=='string'||
    (pr.body!==null&&typeof pr.body!=='string')||
    typeof pr.updated_at!=='string'||!Number.isFinite(Date.parse(pr.updated_at))) return false;
  return !/^writer\//i.test(pr.head.ref)&&!controlled.test(pr.body||'');
}
export async function closeLegacyDebris(snapshot,{readPR,closePR}){
  if(!mayCloseLegacyDebris(snapshot)) return 'DEFER_OWNER_OR_UNPROVEN';
  const live=await readPR(snapshot.number);
  if(!mayCloseLegacyDebris(live)||live.number!==snapshot.number||
    live.head.sha!==snapshot.head.sha||live.head.ref!==snapshot.head.ref||
    live.body!==snapshot.body||live.title!==snapshot.title||live.updated_at!==snapshot.updated_at)
    return 'DEFER_CHANGED_OR_OWNER';
  // This is a conservative recheck, not a provider-atomic PR-close CAS.
  // Never send a close request for an observed governed obligation.
  await closePR(snapshot.number);
  const closed=await readPR(snapshot.number);
  if(closed?.state!=='closed'||closed.merged!==false||closed.head?.sha!==snapshot.head.sha||
    closed.head?.ref!==snapshot.head.ref||closed.body!==snapshot.body)
    throw Error('LEGACY_JANITOR_CLOSE_READBACK_UNPROVEN:'+snapshot.number);
  return 'CLOSED';
}
