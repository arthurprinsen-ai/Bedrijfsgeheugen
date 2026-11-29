// Review candidate: read-only planning, never an authority issuer.
const SHA = /^[a-f0-9]{40}$/;
const REPO = 'arthurprinsen-ai/Bedrijfsgeheugen';
const fields = ['repository','prNumber','owner','obligation','branch','head','main','revision'];
const nonempty = x => typeof x === 'string' && x.trim() === x && x.length > 0 && !/[\x00-\x1f]/.test(x);
const valid = x => x?.repository === REPO && Number.isSafeInteger(x.prNumber) && x.prNumber > 0 && ['owner','obligation','branch','revision'].every(k => nonempty(x[k])) && x.branch !== 'main' && /^([A-Za-z0-9][A-Za-z0-9._/-]*)$/.test(x.branch) && !x.branch.includes('..') && !x.branch.includes('//') && SHA.test(x.head) && SHA.test(x.main);
const same = (a,b) => fields.every(k => a?.[k] === b?.[k]);
const nativeFields = ['repository','prNumber','obligation','branch','head','main'];
const sameNative = (a,b) => nativeFields.every(k => a?.[k] === b?.[k]);
const snapshot = x => x && Object.freeze({...x});
const result = (state, handoff = null) => Object.freeze({state, handoff, mutationAuthority:false, leaseAcquired:false, productionVerified:false, brainAck:false});
// Adapters must be independently authenticated by the protected caller; PR body alone is not authority.
export async function reconcileWriterAuthorization({candidate, readOwnerGrant, readNativeIdentity, readLease, clock = Date.now} = {}) {
 if (!valid(candidate)) return result('INVALID_IDENTITY');
 if (![readOwnerGrant,readNativeIdentity,readLease,clock].every(f=>typeof f==='function')) return result('ADAPTER_REQUIRED');
 const c=Object.freeze(Object.fromEntries(fields.map(k=>[k,candidate[k]])));
 try {
  const grant = snapshot(await readOwnerGrant(c)), now = clock();
  if (!Number.isFinite(now) || !same(c,grant) || grant.state !== 'AUTHORIZED' || !nonempty(grant.receipt) || !Number.isFinite(grant.validUntil) || grant.validUntil <= now) return result('OWNER_AUTHORITY_UNPROVEN');
  const native = await readNativeIdentity(c);
  if (!sameNative(c,native) || native.open !== true) return result('NATIVE_IDENTITY_DRIFT');
  const lease = snapshot(await readLease(c.obligation));
  if (!lease || lease.obligation !== c.obligation || !['ABSENT','PRESENT'].includes(lease.state)) return result('LEASE_UNKNOWN');
  if (lease.state === 'PRESENT') {
   if (!Number.isSafeInteger(lease.generation) || lease.generation < 1 || !Number.isFinite(lease.expiresAt)) return result('LEASE_UNKNOWN');
   const leaseNow = clock();
   if (!Number.isFinite(leaseNow) || leaseNow < now) return result('CLOCK_UNPROVEN');
   if (lease.expiresAt > leaseNow) return result('ACTIVE_LEASE_DEFER');
  }
  const again = snapshot(await readOwnerGrant(c)), current = snapshot(await readNativeIdentity(c)), leaseAgain = snapshot(await readLease(c.obligation)), end = clock();
  if (!same(c,again) || again.state !== 'AUTHORIZED' || again.receipt !== grant.receipt || again.validUntil !== grant.validUntil || !Number.isFinite(end) || end < now || again.validUntil <= end || !sameNative(c,current) || current.open !== true) return result('AUTHORITY_OR_IDENTITY_CHANGED');
  if (!leaseAgain || ['obligation','state','generation','expiresAt','holder','branch','head','main'].some(k=>leaseAgain[k]!==lease[k])) return result('LEASE_CHANGED');
  return result('ORIGINAL_OWNER_HANDOFF_REQUIRED',Object.freeze({...c,grantReceipt:grant.receipt,observedGeneration:lease.state==='PRESENT'?lease.generation:null}));
 } catch { return result('EVIDENCE_UNAVAILABLE'); }
}
