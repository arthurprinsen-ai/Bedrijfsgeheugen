import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyPortalCanonicalBrowserRelease} from '../tools/ci/portal-canonical-browser-release-fence.mjs';

const expectedSha='a'.repeat(40),expectedDeployId='b'.repeat(24);
const input={immutableUrl:`https://${expectedDeployId}--bedrijfsgeheugen.netlify.app`,expectedSha,expectedDeployId,connectionRetries:2};
const release=(over={})=>({ok:true,status:200,json:async()=>({contract:'BRAIN-DELIVERY-v2',context:'production',commit_ref:expectedSha,deploy_id:expectedDeployId,...over})});
const broken=()=>{throw Object.assign(new TypeError('fetch failed'),{cause:{code:'ECONNRESET'}});};
const calls=answers=>{let n=0;return {fetchImpl:async()=>{const a=answers[Math.min(n++,answers.length-1)];return typeof a==='function'?a():a;},count:()=>n};};

test('replay 26 December: a connection that breaks once does not fail the final check',async()=>{
 const c=calls([release(),broken,release()]);
 assert.equal((await verifyPortalCanonicalBrowserRelease({...input,fetchImpl:c.fetchImpl})).sha,expectedSha);
 assert.equal(c.count(),3);
});
test('a connection that stays broken still fails after two retries',async()=>{
 const c=calls([broken]);
 await assert.rejects(verifyPortalCanonicalBrowserRelease({...input,fetchImpl:c.fetchImpl}),/fetch failed/);
 assert.equal(c.count(),3);
});
test('a 403 and another release are final and never retried',async()=>{
 const blocked=calls([{ok:false,status:403}]);
 await assert.rejects(verifyPortalCanonicalBrowserRelease({...input,fetchImpl:blocked.fetchImpl}),/NOT_HTTP_200/);
 assert.equal(blocked.count(),1);
 const other=calls([release({commit_ref:'c'.repeat(40)})]);
 await assert.rejects(verifyPortalCanonicalBrowserRelease({...input,fetchImpl:other.fetchImpl}),/MISMATCH/);
 assert.equal(other.count(),1);
});
