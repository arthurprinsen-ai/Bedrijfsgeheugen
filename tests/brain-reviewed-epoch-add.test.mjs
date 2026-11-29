import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveReviewedEpoch as run} from '../tools/delivery/reviewed-epoch.mjs';
const h='a'.repeat(40),m='b'.repeat(40),review='c'.repeat(40),root='d'.repeat(40),p='tests/new.test.mjs';
const digest=s=>createHash('sha256').update(s).digest('hex');
function fixture(){
 const f={path:p,operation:'add',expectedMainSha256:null,expectedOldSha256:null,content:'test source',contentSha256:digest('test source')};
 const manifest={contract:'brain-writer-patch-handoff-v2',expectedHead:h,expectedBase:m,reviewedMainSha:review,prNumber:6230,obligation:'test',branch:'review/test',files:[f]};
 return {manifest,policy:{contract:'brain-writer-approved-paths-v1',paths:[p]},invocationSha:m,checkoutSha:m,readMain:async()=>m,readPR:async()=>({open:true,headSha:h,baseSha:m,branch:'review/test',obligation:'test'}),verifyAncestor:async()=>true,readFile:async()=>{throw Error('unexpected file read')},provePath:async(path,ref)=>({state:'ABSENT',path,ref,root,mutationAuthority:false})};
}
const invoke=f=>run({...f,manifestBytes:JSON.stringify(f.manifest)});
test('explicit add needs three immutable absence proofs and grants no authority',async()=>{const f=fixture(),refs=[];const prove=f.provePath;f.provePath=async(p,r)=>{refs.push(r);return prove(p,r)};assert.equal((await invoke(f)).writeAuthorized,false);assert.deepEqual(refs,[review,m,h]);});
for(const ref of [review,m,h])test('existing path at '+ref[0]+' denies add',async()=>{const f=fixture(),prove=f.provePath;f.provePath=async(p,r)=>r===ref?{state:'PRESENT'}:prove(p,r);await assert.rejects(invoke(f),/ADD_ABSENCE_UNPROVEN/);});
test('provider error denies add',async()=>{const f=fixture();f.provePath=async()=>{throw Error('GITHUB_API_403')};await assert.rejects(invoke(f),/403/);});
test('mismatched proof ref denied',async()=>{const f=fixture();f.provePath=async(path)=>({state:'ABSENT',path,ref:h,root,mutationAuthority:false});await assert.rejects(invoke(f),/ADD_ABSENCE_UNPROVEN/);});
test('content digest drift denied',async()=>{const f=fixture();f.manifest.files[0].content='changed';await assert.rejects(invoke(f),/INVALID_ADD_CONTRACT/);});
test('unapproved path denied',async()=>{const f=fixture();f.policy.paths=['other'];await assert.rejects(invoke(f),/PATH_NOT_APPROVED/);});
test('missing proof adapter denied',async()=>{const f=fixture();delete f.provePath;await assert.rejects(invoke(f),/INVALID_ADD_CONTRACT/);});
test('unknown operation denied',async()=>{const f=fixture();f.manifest.files[0].operation='upsert';await assert.rejects(invoke(f),/INVALID_PATCH_OPERATION/);});
test('non-null old digest denied',async()=>{const f=fixture();f.manifest.files[0].expectedOldSha256=digest('');await assert.rejects(invoke(f),/INVALID_ADD_CONTRACT/);});
