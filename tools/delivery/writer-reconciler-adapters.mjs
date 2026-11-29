// Review-only bridge: no database or GitHub mutation methods are exposed.
import { reconcileWriterAuthorization } from './writer-authorization-reconciler.mjs';
export const LEASE_READ_SQL = `select obligation, generation::text, holder, branch, branch_sha, main_sha, case when expires_at = '-infinity'::timestamptz then null else extract(epoch from expires_at)*1000 end as expires_ms from writer_control.authority where obligation = $1`;
export async function planOriginalWriterRecovery({candidate,github,readApprovedOwnerGrant,readOnlyQuery,clock=Date.now}={}) {
 if (typeof github?.readReviewedPR !== 'function' || typeof github?.readHead !== 'function' || typeof readApprovedOwnerGrant !== 'function' || typeof readOnlyQuery !== 'function') return reconcileWriterAuthorization({candidate});
 return reconcileWriterAuthorization({candidate,clock,readOwnerGrant:readApprovedOwnerGrant,
  async readNativeIdentity(c) {
   const p=await github.readReviewedPR(c.prNumber);
   const [main,branchHead]=await Promise.all([github.readHead('main'),github.readHead(c.branch)]);
   if (branchHead!==p.headSha) throw Error('NATIVE_BRANCH_HEAD_DRIFT');
   return {repository:'arthurprinsen-ai/Bedrijfsgeheugen',prNumber:p.number,obligation:p.obligation,branch:p.branch,head:p.headSha,main,open:p.open===true};
  },
  async readLease(obligation) {
   const rows=await readOnlyQuery(LEASE_READ_SQL,[obligation]);
   if(!Array.isArray(rows)||rows.length>1) throw Error('LEASE_INVENTORY_UNPROVEN');
   if(rows.length===0)return {obligation,state:'ABSENT'};
   const r=rows[0];
   if(r.obligation!==obligation||typeof r.generation!=='string'||!/^\d+$/.test(r.generation)) throw Error('LEASE_IDENTITY_UNPROVEN');
   const generation=Number(r.generation);
   const released=r.expires_ms===null&&r.holder===null&&r.branch===null&&r.branch_sha===null&&r.main_sha===null;
   if(!released && (r.expires_ms===null||!['string','number'].includes(typeof r.expires_ms)||String(r.expires_ms).trim()==='')) throw Error('LEASE_EXPIRY_UNPROVEN');
   if(released&&generation===0)return {obligation,state:'ABSENT'};
   return {obligation,state:'PRESENT',generation,holder:r.holder,branch:r.branch,head:r.branch_sha,main:r.main_sha,expiresAt:released?0:Number(r.expires_ms)};
  }
 });
}
