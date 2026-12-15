import test from 'node:test';
import assert from 'node:assert/strict';
import {planRegulatoryOwnerRetirement} from '../tools/delivery/regulatory-owner-terminal-retirement.mjs';
import {verifyOpenRegulatoryPredecessor} from '../tools/delivery/terminal-migration-identity.mjs';
const obligation='regulatory-source-watch-47516432500',repo='arthurprinsen-ai/Bedrijfsgeheugen',head='795b5bf2a85511cf7e08723ec4951c5b410e61e7',blob='f2b1a7a9e43bccd42b535215d155ce1872284ebd',merge='c'.repeat(40),candidate='d'.repeat(40),main='e'.repeat(40);
function fixture(state='closed'){
 const base={ref:'main',repo:{full_name:repo}};
 const predecessor={number:6365,state,merged:false,head:{sha:head,ref:'writer/regulatory-source-watch/47516432500',repo:{full_name:repo}},base,changed_files:1,body:['Obligation-ID: '+obligation,'Regulatory-Candidate-Type: source-observation','Writer-Lease-State: TERMINAL_DELIVERY','Writer-Lease-Head: '+head,'Writer-Lease-Obligation: '+obligation,'Writer-Lease-NonOwner-Action: DEFER','Writer-Lease-Owner: '+obligation,'Writer-Lease-Scope: data/regulatory-source-state.json','Writer-Lease-Release: MERGED_AND_PRODUCTION_READBACK_AND_LEARNING_WRITEBACK'].join('\n')};
 const successor={number:6431,state:'closed',merged:true,merge_commit_sha:merge,head:{sha:candidate,repo:{full_name:repo}},base,body:['Obligation-ID: '+obligation,'Supersedes: 6365','Writer-Lease-State: RELEASED','Terminal-State: LIVE_BEWEZEN','Terminal-Main-SHA: '+merge,'Terminal-Production-Readback: main:'+merge,'Terminal-Skill-Projection-Run: 46038507380'].join('\n')};
 const run={id:456,path:'.github/workflows/obligation-terminal-closure.yml',event:'workflow_dispatch',head_branch:'main',head_sha:main,repository:{full_name:repo},display_title:'Obligation Terminal Closure PR #6431',status:'completed',conclusion:'success'};
 const job={run_id:456,name:'close-obligation',conclusion:'success',steps:['Persist canonical Brain terminal evidence before terminal claim','Persist terminal evidence and release writer lease','Publish immutable terminal evidence'].map(name=>({name,conclusion:'success'}))};
 const evidence={contract:'POWERHOUSE-GITHUB-DELIVERY-STATE-MACHINE-v1',terminal_state:'LIVE_BEWEZEN',obligation_id:obligation,candidate_head_sha:candidate,main_merge_sha:merge,skill_projection_required:true,skill_projection_run_id:46038507380,writer_lease_state:'RELEASED',outcome_evidence:true,verified:true,production_readback_mode:'github_main',production_observed_sha:merge};
 return {predecessor,successor,files:[{filename:'data/regulatory-source-state.json',status:'modified',sha:blob}],originalBlob:blob,successorBlob:blob,currentBlob:blob,expectedHead:head,headRecheck:head,repo,run,job,evidence,mainSha:main,protectedRunAncestry:true,protectedMergeAncestry:true};
}
test('closed-unmerged exact predecessor with active lease is owner-retirement ready, not released',()=>{
 const x=planRegulatoryOwnerRetirement(fixture());
 assert.equal(x.receipt.status,'OWNER_TERMINAL_RETIREMENT_READY');
 assert.equal(x.receipt.writer_lease_released,false);
 assert.equal(x.receipt.predecessor,6365);
 assert.equal(x.receipt.predecessor_head,head);
 assert.match(x.body,/Writer-Lease-State: RELEASED_SUPERSEDED/);
});
test('original open path retains exact proof and no authority',()=>{
 const x=planRegulatoryOwnerRetirement(fixture('open'));
 assert.equal(x.receipt.writer_lease_released,false);
 assert.equal(x.receipt.status,'OWNER_TERMINAL_RETIREMENT_READY');
});
test('open-only public verifier still rejects a closed predecessor',()=>{
 assert.throws(()=>verifyOpenRegulatoryPredecessor({...fixture(),obligation}),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
});
for(const [name,mutate] of [
 ['closed alone cannot authorize release',x=>{x.successor.merged=false}],
 ['merged predecessor is rejected',x=>{x.predecessor.merged=true}],
 ['unknown predecessor state is rejected',x=>{x.predecessor.state='unknown'}],
 ['changed predecessor head is rejected',x=>{x.headRecheck=main}],
 ['wrong expected head is rejected',x=>{x.expectedHead=main}],
 ['wrong owner is rejected',x=>{x.predecessor.body=x.predecessor.body.replace('Writer-Lease-Owner: '+obligation,'Writer-Lease-Owner: wrong')}],
 ['missing active lease is rejected',x=>{x.predecessor.body=x.predecessor.body.replace('TERMINAL_DELIVERY','RELEASED')}],
 ['ambiguous lease state is rejected',x=>{x.predecessor.body+='\nWriter-Lease-State: TERMINAL_DELIVERY'}],
 ['missing source path is rejected',x=>{x.files=[]}],
 ['different current source blob is rejected',x=>{x.currentBlob=main}],
 ['wrong successor obligation is rejected',x=>{x.successor.body=x.successor.body.replace(obligation,'regulatory-source-watch-1')}],
 ['unverified receipt is rejected',x=>{x.evidence.verified=false}],
 ['missing production proof is rejected',x=>{x.evidence.production_observed_sha=null}],
 ['wrong terminal run is rejected',x=>{x.run.display_title='Obligation Terminal Closure PR #999'}],
 ['unproven protected merge is rejected',x=>{x.protectedMergeAncestry=false}],
 ['missing terminal job evidence is rejected',x=>{x.job.steps.pop()}],
 ['wrong successor source is rejected',x=>{x.evidence.candidate_head_sha=main}],
 ['wrong original repository is rejected',x=>{x.repo='other/repo'}],
 ['wrong original scope is rejected',x=>{x.predecessor.body=x.predecessor.body.replace('Writer-Lease-Scope: data/regulatory-source-state.json','Writer-Lease-Scope: netlify.toml')}]
])test(name,()=>{const x=fixture();mutate(x);assert.throws(()=>planRegulatoryOwnerRetirement(x),/UNPROVEN/);});
