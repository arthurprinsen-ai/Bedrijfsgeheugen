import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPublicKey} from 'node:crypto';
import {installation,protectedInputs,checkedPolicy,runProtectedPatch} from '../tools/delivery/reviewed-supervisor.mjs';

// Public RFC 8032 verification vectors only. No signing material or network.
const spki=hex=>Buffer.from('302a300506032b6570032100'+hex,'hex').toString('base64');
const policyKey=spki('d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a');
const issuer=createPublicKey({key:Buffer.from(policyKey,'base64'),format:'der',type:'spki'});
const manifest={contract:'brain-writer-patch-handoff-v2',obligation:'isolated',candidatePaths:['example.txt']};
const approved={contract:'brain-writer-approved-paths-v1',paths:manifest.candidatePaths};
const proof={owner:'original',manifestSha256:'a'.repeat(64),policy:{
 owner:'original',patchOnly:true,mergeAuthority:false,productionAuthority:false,
 writerAppId:15368,writerEnvironment:'writer-patch-approval',obligation:'isolated',
 manifestSha256:'a'.repeat(64),paths:approved.paths,
 approverKey:spki('3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c'),
 providerKey:spki('fc51cd8e6218a1a38da47ed00230f0580816ed13ba3303ac5deb911548908025'),
 observer:{...installation,writerAppId:15368,writerUserId:41898282,reviewMode:'human',reviewerId:444,
   reviewKey:spki('278117fc144c72340f67d0f2316e8386ceffbf2b2428c9c51fef7c597f1d426e')}
}};
test('public installation facts never confer authority, scope drift and key reuse fail closed',()=>{
 const p=checkedPolicy(proof,manifest,approved,issuer);
 assert.equal(p.observer.botId,371556927);
 for(const drift of [{appId:5916428},{slug:'other'},{installationId:1},{botId:1},{accountId:7},
   {repositoryId:7},{reviewMode:'app'},{reviewKey:policyKey},{reviewKey:p.providerKey},{writerUserId:371556927}]){
   assert.throws(()=>checkedPolicy({...proof,policy:{...proof.policy,observer:{...p.observer,...drift}}},manifest,approved,issuer));
 }
 for(const drift of [{owner:'other'},{paths:[]},{paths:['other']},{providerKey:proof.policy.approverKey},
   {productionAuthority:true},{mergeAuthority:true},{writerEnvironment:'other'},{manifestSha256:'stale'}])
   assert.throws(()=>checkedPolicy({...proof,policy:{...proof.policy,...drift}},manifest,approved,issuer));
 assert.throws(()=>checkedPolicy(proof,manifest,{...approved,paths:[]},issuer));
});
test('unsigned, missing and malformed external inputs cannot reach the writer',async()=>{
 const cfg={origin:'https://example.invalid',owner:'original',policyKey};
 const requests=[];
 const input={manifestBytes:JSON.stringify(manifest),policyBytes:JSON.stringify(approved),
   holder:'github-actions:123:1',main:'a'.repeat(40),actor:'123',request:async(kind,payload)=>{
     requests.push(kind);return {bytes:JSON.stringify({...payload,...proof}),signature:''};
   }};
 for(const bootstrap of ['',undefined,'{}',JSON.stringify({...cfg,origin:'http://example.invalid'}),
   JSON.stringify({...cfg,origin:'https://example.invalid/anything'})])
   await assert.rejects(protectedInputs({...input,bootstrap}));
 assert.deepEqual(requests,[]);
 await assert.rejects(protectedInputs({...input,bootstrap:JSON.stringify(cfg)}));
 assert.deepEqual(requests,['policy']);
 await assert.rejects(runProtectedPatch({...input,authorizedPgQuery:()=>assert.fail()}),/NOT_AUTHORIZED/);
});
test('manual protected supervisor only, no fallback to v1 or BG169',()=>{
 const read=p=>readFileSync(p,'utf8');
 const job=read('.github/workflows/powerhouse-delivery-recovery-supervisor.yml').split('  authorized-patch-handoff:')[1].split('  release-app-identity-proof:')[0];
 assert.match(job,/environment: writer-patch-approval/);
 assert.match(job,/REVIEWED_V2_PUBLIC_TRUST: \$\{\{ vars\.REVIEWED_V2_PUBLIC_TRUST \}\}/);
 assert.doesNotMatch(job,/id-token: write|pull-requests: write/);
 const entry=read('scripts/ci/authorized-writer-handoff.mjs');
 assert.match(entry,/await preflightReviewedWriterHandoff[\s\S]*await runProtectedPatch[\s\S]*\}else\{\s*const result=await runAuthorizedWriterHandoff/);
 assert.doesNotMatch(read('.github/workflows/unified-brain-delivery.yml'),/runProtectedPatch|writer-patch-approval/);
});

import {requireIndependentReviews} from '../tools/delivery/reviewed-supervisor.mjs';
test('independent security, admission and protected approval evidence are mandatory even with an installed App',()=>{
 const evidence={approverId:123,securityReviewerId:234,environmentReviewerId:345,
  approver:'other',securityReviewRef:'security-ref',environmentApprovalRef:'job-ref',
  environment:'writer-patch-approval',independentApprovalVerified:true,
  securityReviewVerified:true,protectedApprovalVerified:true};
 const check=drift=>requireIndependentReviews({...evidence,...drift},proof.policy,'original','111','holder');
 check({});
 for(const drift of [{securityReviewerId:111},{approver:'original'},{approver:'holder'},
   {environmentReviewerId:111},{approverId:installation.botId},{approverId:41898282},
   {securityReviewVerified:false},{independentApprovalVerified:false},{protectedApprovalVerified:false},
   {environmentApprovalRef:'security-ref'},{securityReviewRef:''},{environment:'other'}])
   assert.throws(()=>check(drift),/NOT_AUTHORIZED/);
});
