import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MIRA_CASES} from '../supabase/functions/_shared/mira-entrepreneur-caption.mjs';
import {resolveMiraFrozenWinner} from '../supabase/functions/_shared/mira-frozen-winner-contract.mjs';
import {reviewScope,createInventory,exactPriorExtraction,createVisualRequest,assessCreativeVerdict,proofIdentity,existingReviewMatches,sha256,base64Image} from '../supabase/functions/_shared/mira-distinct-start-review.mjs';
import {independentCreativeStartReview} from '../supabase/functions/_shared/mira-distinct-start-review-runtime.mjs';
const date='2026-12-31';
// Public CI uses only deterministic synthetic fixtures. Native source receipts
// are reviewed separately, never embedded in the public repository.
function syntheticFixture(){
 const id='12345678-1234-1234-1234-123456789abc',problem=MIRA_CASES.find(x=>x.id==='PH-P007'),sourceURL='https://example.invalid/synthetic-source';
 const dates=['2026-12-28','2026-12-29','2026-12-30'];
 const publications=dates.map((d,i)=>{const h=String(i+1).repeat(64);const external_id=String(1000+i);return {publication_date:d,status:'LIVE_PROVEN',external_id,canonical_url:'https://www.instagram.com/reel/synthetic_fixture_'+i+'/',live_proven_at:'2026-12-31T12:00:00Z',final_media_sha256:h,provider_truth_verified:true,evidence_provider_post_id:external_id,proof_fingerprint:'instagram-router-proof:'+d+':'+h,media_url:'https://cdn.openart.ai/openart-ai/production/2099-01/create-video/synthetic-fixture-'+i+'.mp4',intended_scene:'synthetic scene '+i,republish_forbidden:true}});
 const proofs=publications.map(p=>({publication_date:p.publication_date,fingerprint:p.proof_fingerprint,provider_status:'prepublish_verified',provider_post_id:'preflight:'+p.final_media_sha256.slice(0,24),identity_gate_result:'PASS',exact_media_retrievable:true,exact_media_sha256:p.final_media_sha256,media_url:p.media_url,proof_lineage:{media_type:'reel',instagram_visual:{frame_evidence:['start','middle','end'].map((position,i)=>({position,seconds:[0,4,7.75][i],verified:true,sha256:String(i+5).repeat(64),master_reference_sha256:'a'.repeat(64)}))}}}));
 return {winner:{run_date:date,recommendation_id:id},lineage:{run_date:date,winner_recommendation_id:id,state:'WINNER_FROZEN',source_evidence:{source_hash:'b'.repeat(64),source_url:sourceURL}},recommendation:{recommendation_id:id,status:'accepted',evidence:{source_backed:true,source_url:sourceURL,source_title:'Synthetic source',approved_canonical_problem_id:problem.id,approved_mira_scene:problem.scene}},job:{id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',tenant_id:'canonical',channel:'instagram',post_type:'reel',publication_date:date,status:'WAITING_ASSET',attempts:0,selected_provider:'openart',required_provider:'openart',provider_connection_state:'READY',last_error:null,republish_forbidden:false,updated_at:'2026-12-31T12:00:00Z',asset_manifest:{recommendation_id:id,daily_winner_recommendation_id:id,openart_project_id:'rUF5anXD47gVokckYjf9'}},ob:{publication_date:date,status:'BLOCKED',external_id:null,live_proven_at:null,evidence:{}},publications,proofs,duration:publications.map(p=>({publication_date:p.publication_date,original_duration:'8',job_hash:p.final_media_sha256}))};
}
const fixture=syntheticFixture();
const mediaUrl='https://cdn.openart.ai/openart-ai/production/2099-01/create-image/synthetic-start.png';
const plan='Continue the opening pose while Mira retypes one anonymized customer correction at the CRM, then revises the planning record and enters the same correction in finance. Keep her face visible and show separate hand actions.';
const resolve=x=>resolveMiraFrozenWinner(date,{winner:x.winner,lineage:x.lineage,recommendation:x.recommendation,job:x.job});
const scope=(x=fixture,opts={})=>reviewScope({date,resolved:resolve(x),job:x.job,ob:x.ob,plan,mediaUrl,...opts});
const getInventory=(fn=()=>{})=>{let x=structuredClone(fixture);fn(x);return createInventory(scope(x),x.publications,x.proofs);};
const flags=r=>{for(const k of ['may_spend','may_claim','may_publish','proof_verified'])assert.equal(r[k],false,k);};
const goodVerdict={face_identity_match:true,face_identity_confidence:0.98,face_clear:true,candidate_first_action_visible:true,candidate_matches_frozen_scene:true,motion_plan_matches_source:true,physical_motion_feasible:true,distinct_from_prior_1:true,distinct_from_prior_2:true,distinct_from_prior_3:true,text_template_or_placeholder:false,confidence:0.96,candidate_visible_action:'synthetic candidate action',prior_1_observed_action:'synthetic prior action one',prior_2_observed_action:'synthetic prior action two',prior_3_observed_action:'synthetic prior action three',motion_plan_evidence:'synthetic motion plan detail',reason:'synthetic assessment for regression only'};
test('frozen source and exact original canonical job accepted only for review',()=>{let x=scope();assert.equal(x.ok,true);assert.equal(x.source.canonical_problem_id,'PH-P007');flags(x);});
test('historical sent job remains ineligible',()=>{let x=structuredClone(fixture);x.ob.external_id='123';assert.equal(scope(x).ok,false);});
test('veto wins',()=>{let x=structuredClone(fixture);x.ob.evidence.veto={active:true};assert.equal(scope(x).ok,false);});
test('claimed original lineage cannot be reviewed as a fresh candidate',()=>{let x=structuredClone(fixture);x.job.status='CLAIMED';assert.equal(scope(x).ok,false);});
test('caller cannot replace frozen source',()=>{let x=structuredClone(fixture);x.lineage.source_evidence.source_hash='wrong';assert.equal(scope(x).ok,false);});
test('third party URL rejects',()=>assert.equal(scope(fixture,{mediaUrl:'https://cdn.openart.ai.evil.test/asset.png'}).ok,false));
test('previous mug/laptop motion contradicts start pose',()=>assert.equal(scope(fixture,{plan:'She raises the mug, sips and drinks from it while looking at the camera.'}).ok,false));
test('three canonical publication and prior media/frame receipts join',()=>{let r=getInventory();assert.equal(r.state,'ORIGINAL_COMPARISON_INVENTORY_READY_NOT_REVIEWED');assert.equal(r.inventory.length,3);assert.ok(r.inventory.every(i=>i.expected_frames.length===3));flags(r);});
test('changed prior media hash rejects',()=>assert.equal(getInventory(x=>x.proofs[0].exact_media_sha256='0'.repeat(64)).state,'COMPARISON_SOURCE_NOT_PROVEN'));
test('missing historical frame rejects',()=>assert.equal(getInventory(x=>x.proofs[0].proof_lineage.instagram_visual.frame_evidence.pop()).state,'COMPARISON_SOURCE_NOT_PROVEN'));
test('nonoriginal prior dates cannot replace required ones',()=>assert.equal(getInventory(x=>x.publications[0].publication_date='2026-12-27').state,'COMPARISON_SOURCE_NOT_PROVEN'));
test('repeated scene always rejects even when face score high',()=>{let r=assessCreativeVerdict({...goodVerdict,distinct_from_prior_2:false});assert.equal(r.accepted_for_staging_only,false);flags(r);});
test('semantic source or motion mismatch rejects',()=>{assert.equal(assessCreativeVerdict({...goodVerdict,candidate_matches_frozen_scene:false}).accepted_for_staging_only,false);assert.equal(assessCreativeVerdict({...goodVerdict,motion_plan_matches_source:false}).accepted_for_staging_only,false);});
test('uncertain identity rejects without lowering existing threshold',()=>assert.equal(assessCreativeVerdict({...goodVerdict,face_identity_confidence:0.79}).accepted_for_staging_only,false));
test('missing actual prior observations rejects',()=>assert.equal(assessCreativeVerdict({...goodVerdict,prior_3_observed_action:''}).accepted_for_staging_only,false));
test('positive synthetic verdict is staging only, never final media or spend',()=>{let r=assessCreativeVerdict(goodVerdict);assert.equal(r.accepted_for_staging_only,true);flags(r);assert.equal(r.actual_video_proven,false);assert.equal(r.final_media_proven,false);});
const masterBytes=Uint8Array.from([255,216,255,1,2,3]),candidateBytes=Uint8Array.from([137,80,78,71,13,10,26,10,1,2,3]);
const masterHash=await sha256(masterBytes),frameBytes=Uint8Array.from([255,216,255,7,8,9]),frameHash=await sha256(frameBytes),src=Buffer.from(frameBytes).toString('base64');
const makeExtraction=i=>({ok:true,contract:'instagram-exact-video-frame-extraction-v2',native_dimensions_verified:true,native_width:1080,native_height:1920,source_video_sha256:i.expected_sha256,mediaUrl:i.media_url,frames:i.expected_frames.map(f=>({position:f.position,seconds:f.seconds,mediaType:'image/jpeg',imageBase64:src}))});
const syntheticItem=structuredClone(getInventory().inventory[0]);syntheticItem.expected_frames.forEach(f=>{f.sha256=frameHash;f.master_reference_sha256=masterHash;});
test('original extracted source SHA must match actual native proof',async()=>assert.rejects(exactPriorExtraction(syntheticItem,{...makeExtraction(syntheticItem),source_video_sha256:'d'.repeat(64)},masterHash),/VIDEO_HASH_OR_FORMAT_MISMATCH/));
test('matching source SHA, positions and fixture frame hashes bind reviewed bytes',async()=>assert.equal((await exactPriorExtraction(syntheticItem,makeExtraction(syntheticItem),masterHash)).length,3));
test('substituted extracted JPEG bytes reject even when source video hash matches',async()=>{let e=makeExtraction(syntheticItem);e.frames[1].imageBase64=Buffer.from(masterBytes).toString('base64');await assert.rejects(exactPriorExtraction(syntheticItem,e,masterHash),/FRAME_HASH_MISMATCH/);});
test('unsafe overlong or malformed base64 input rejects',()=>assert.throws(()=>base64Image('A'.repeat(2000001)),/FRAME_BYTES_INVALID/));
test('model request includes actual ordered three frames per prior clip and candidate/master',async()=>{let i=getInventory();let f=await exactPriorExtraction(syntheticItem,makeExtraction(syntheticItem),masterHash);let r=createVisualRequest({scope:scope(),inventory:i,candidate:{data:'test',mime:'image/png'},master:{data:'test',mime:'image/jpeg'},priorFrames:[f,f,f]});assert.equal(r.content.filter(x=>x.type==='image').length,11);assert.match(r.instructions,/NOT a different story/);});
test('review uniqueness independent of proposed motion and does not confuse final media fingerprint',async()=>{const hash=await sha256(candidateBytes),key=proofIdentity(date,hash);assert.match(key.fingerprint,/^mira-creative-start-review-v1:/);assert.equal(key.provider_post_id,'creative-start:'+hash.slice(0,24));assert.equal(existingReviewMatches({exact_media_sha256:hash,proof_lineage:{contract:'mira-independent-distinct-start-review-v1',source_hash:'s',motion_plan_sha256:'different',job_id:'j',prior_inventory_sha256:'p'}},{image_sha256:hash,source_hash:'s',motion_plan_sha256:'original',job_id:'j',prior_inventory_sha256:'p'}),false);});
function mockRuntime({sourceChanged=false,failExtract=false,loseReservation=false,modelFailure=false}={}){
 const x=structuredClone(fixture);
 // Synthetic bytes and matching synthetic frame hashes, explicitly NOT new provider evidence.
 x.proofs.forEach(p=>p.proof_lineage.instagram_visual.frame_evidence.forEach(f=>{f.sha256=frameHash;f.master_reference_sha256=masterHash;}));
 const pubs=x.publications.map(p=>({publication_date:p.publication_date,status:p.status,external_id:p.external_id,canonical_url:p.canonical_url,live_proven_at:p.live_proven_at,tenant_id:'canonical',channel:'instagram',evidence:{final_media_sha256:p.final_media_sha256,provider_truth_verified:true,provider_post_id:p.evidence_provider_post_id,proof_fingerprint:p.proof_fingerprint,media_url:p.media_url,mira_entrepreneur_scene:p.intended_scene,republish_forbidden:true}}));
 const jobs=x.duration.map(d=>({publication_date:d.publication_date,tenant_id:'canonical',channel:'instagram',asset_manifest:{duration:d.original_duration},proof_manifest:{final_media_sha256:d.job_hash}}));
 const proofs=x.proofs.map(p=>({...p,channel:'instagram',provider:'openart'}));
 const data={content_publication_obligations:[{...x.ob,tenant_id:'canonical',channel:'instagram'},...pubs],powerhouse_instagram_media_jobs_v1:[x.job,...jobs],powerhouse_instagram_daily_winners_v1:[x.winner],powerhouse_mira_problem_lineage_v1:[x.lineage],powerhouse_content_recommendations:[x.recommendation],powerhouse_media_proof_evidence_v1:proofs,brain_ai_governance_registry:[{tenant_id:'canonical',use_case_id:'supabase-powerhouse-instagram-media-verifier-v1',model_id:'MOCK',provider:'OpenAI',approved:true,lifecycle_status:'ACTIVE'}]};
 let writes=[],visionCalls=0,extractCalls=0;
 class Query{
  constructor(t){this.t=t;this.filters=[];this.mode='read';}
  select(){return this} eq(k,v){this.filters.push(r=>r[k]===v);return this} in(k,v){this.filters.push(r=>v.includes(r[k]));return this}
  insert(v){this.mode='insert';this.value=v;return this} update(v){this.mode='update';this.value=v;return this}
  execute(){let rows=data[this.t].filter(r=>this.filters.every(f=>f(r)));
   if(this.mode==='insert'){if(loseReservation||data[this.t].some(r=>r.fingerprint===this.value.fingerprint))return {data:null,error:{code:'23505'}};data[this.t].push(this.value);writes.push({op:'insert',table:this.t,row:this.value});rows=[this.value];}
   if(this.mode==='update'){for(let r of rows)Object.assign(r,this.value);writes.push({op:'update',table:this.t,row:this.value});}
   return {data:rows,error:null};
  }
  async maybeSingle(){let r=this.execute();return r.error?r:{data:r.data[0]||null,error:null};}
  then(ok,err){return Promise.resolve(this.execute()).then(ok,err);}
 }
 const db={from:t=>new Query(t),rpc:async()=>({data:'mock-key-never-used-externally',error:null})};
 const fetchImpl=async(url,params)=>{
  if(url.includes('instagram-video-frames')){extractCalls++;let j=JSON.parse(params.body);let item=getInventory().inventory.find(i=>i.media_url===j.mediaUrl);item=structuredClone(item);item.expected_frames.forEach(f=>{f.sha256=frameHash;f.master_reference_sha256=masterHash;});let e=makeExtraction(item);if(failExtract)e.source_video_sha256='f'.repeat(64);return new Response(JSON.stringify(e),{status:200,headers:{'content-type':'application/json'}});}
  if(url===mediaUrl)return new Response(candidateBytes,{status:200,headers:{'content-type':'image/png'}});
  return new Response(masterBytes,{status:200,headers:{'content-type':'image/jpeg'}});
 };
 const vision=async()=>{visionCalls++;if(sourceChanged)data.powerhouse_instagram_media_jobs_v1[0].updated_at='different';if(modelFailure)throw new Error('MOCK_TRANSPORT_FAILURE');return goodVerdict};
 const run=()=>independentCreativeStartReview({db,token:'mock-token-never-used-externally',date,input:{provider:'openart',mediaType:'image',mediaUrl,motionPlan:plan},dimensions:(_,mime)=>mime==='image/png'?{width:1296,height:2304}:{width:928,height:1152},toBase64:b=>Buffer.from(b).toString('base64'),fetchImpl,vision});
 return {run,writes,counts:()=>({visionCalls,extractCalls})};
}
test('runtime synthetic success writes only original proof table, one reservation and one outcome, no publication',async()=>{let m=mockRuntime(),r=await m.run();assert.equal(r.status,200);assert.equal(r.body.accepted_for_staging_only,true);flags(r.body);assert.deepEqual(m.counts(),{visionCalls:1,extractCalls:3});assert.equal(m.writes.length,2);assert.ok(m.writes.every(x=>x.table==='powerhouse_media_proof_evidence_v1'));assert.equal(m.writes[0].row.identity_gate_result,'UNPROVEN');assert.equal(m.writes[1].row.proof_lineage.final_media_proven,false);let r2=await m.run();assert.equal(r2.body.already_reserved,true);assert.deepEqual(m.counts(),{visionCalls:1,extractCalls:3});});
test('lost reservation never calls external extractor/vision',async()=>{let m=mockRuntime({loseReservation:true}),r=await m.run();assert.equal(r.status,409);assert.deepEqual(m.counts(),{visionCalls:0,extractCalls:0});});
test('wrong native video hash stops before model; pending reservation prevents repeat',async()=>{let m=mockRuntime({failExtract:true}),r=await m.run();assert.equal(r.status,503);assert.equal(m.counts().visionCalls,0);assert.equal(m.writes.length,1);let r2=await m.run();assert.equal(r2.body.already_reserved,true);assert.equal(r2.status,202);assert.equal(m.counts().extractCalls,3);});
test('model transport failure leaves pending and never retries paid call',async()=>{let m=mockRuntime({modelFailure:true});let a=await m.run();assert.equal(a.status,503);assert.equal(m.writes.length,1);let b=await m.run();assert.equal(b.body.already_reserved,true);assert.equal(m.counts().visionCalls,1);});
test('source change after model prevents accepting review result',async()=>{let m=mockRuntime({sourceChanged:true});let a=await m.run();assert.equal(a.status,503);assert.equal(m.writes.length,1);assert.equal(m.counts().visionCalls,1);});

test('native integration creative role exits before existing publication mutation and frame receipt hashes exact extracted input',()=>{
 const verifier=fs.readFileSync(new URL('../supabase/functions/powerhouse-instagram-media-verifier/index.ts',import.meta.url),'utf8');
 const branch=verifier.indexOf('if(verificationRole===DISTINCT_START_ROLE)');
 assert.ok(branch>0&&branch<verifier.indexOf('const writeObligation='));
 assert.match(verifier.slice(branch,branch+400),/return json\(result.body,result.status\)/);
 const extractor=fs.readFileSync(new URL('../netlify/functions/instagram-video-frames.mjs',import.meta.url),'utf8');
 assert.match(extractor,/const source_video_sha256=createHash\('sha256'\).update\(bytes\).digest\('hex'\)/);
 assert.ok(extractor.indexOf('const source_video_sha256=')<extractor.indexOf('await writeFile(input,bytes)'));
 assert.match(extractor,/native_height:actual.height,source_video_sha256,mediaUrl,duration,frames,context_frames/);
});

test('existing router exposes the staging review before generation, with no producer spend or claim',()=>{
 const router=fs.readFileSync(new URL('../supabase/functions/powerhouse-instagram-media-router/index.ts',import.meta.url),'utf8');
 const branch=router.indexOf("if(action==='review_creative_start'){");
 assert.ok(branch>0&&branch<router.indexOf("if(action==='pin_generation')"));
 const segment=router.slice(branch,branch+1050);
 assert.match(segment,/powerhouse-instagram-media-verifier/);
 assert.match(segment,/verificationRole:'creative_start_candidate'/);
 assert.match(segment,/writeObligation:false/);
 assert.match(segment,/may_spend:false,may_claim:false,may_publish:false/);
 assert.doesNotMatch(segment,/db\.rpc\('powerhouse_claim/);
 const handoff=scope().source.original_review_action;
 assert.equal(handoff.action,'review_creative_start');
 assert.equal(handoff.requires_existing_openart_image,true);
 assert.equal(handoff.may_spend,false);
});
