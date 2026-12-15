import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { reviewLinkedInImageBytes } from '../supabase/functions/_shared/linkedin-image-independent-review.mjs';
import { companyImageIntent,ownedCompanyCardIntent,ownedCompanyCard,storeOwnedCompanyCard,prepareCompanyImage } from '../supabase/functions/_shared/linkedin-company-image-upload.mjs';

const bytes = Uint8Array.of(137,80,78,71,13,10,26,10,1);
const hash = createHash('sha256').update(bytes).digest('hex');
const channel = 'linkedin_company', runDate = '2026-12-04', textHash = 'a'.repeat(64);
const author = 'urn:li:organization:18234216', urn = 'urn:li:image:A123';
const manifest = {contract:'LINKEDIN-SINGLE-IMAGE-MANIFEST-v1',run_date:runDate,channel,channel_id:'6a70381699afb44349f0fb36',
 final_text_hash:textHash,final_media_sha256:hash,mime_type:'image/png',provider_image_urn:urn,author_urn:author};
const uploadReceipt = {contract:'LINKEDIN-VERIFIED-IMAGE-UPLOAD-v1',owner:'powerhouse-social-publisher',status:'AVAILABLE',
 run_date:runDate,channel,provider_image_urn:urn,uploaded_media_sha256:hash,author_urn:author};
const opts={channel,runDate,textHash,manifest,uploadReceipt,storageBase:'https://example.supabase.co'};
const response = data => new Response(data,{headers:{'content-type':'image/png'}});

test('the independent receipt is issued for the exact canonical bytes and corresponding uploader evidence',async()=>{
 const record=await reviewLinkedInImageBytes({...opts,fetchFile:async(url,settings)=>{
  assert.equal(String(url),'https://example.supabase.co/storage/v1/object/public/media/linkedin-reviewed/'+hash+'.png');
  assert.equal(settings.redirect,'error');
  return response(bytes);
 }});
 assert.deepEqual(record,{contract:'LINKEDIN-INDEPENDENT-IMAGE-REVIEW-v1',approved:true,exact_file_bytes_verified:true,approved_manifest:manifest});
});
test('unapproved author, changed copy, missing upload and modified bytes cannot yield a receipt',async()=>{
 const fetchFile=()=>{throw Error('must not fetch')};
 for(const change of [{uploadReceipt:null},{textHash:'b'.repeat(64)},{uploadReceipt:{...uploadReceipt,author_urn:'urn:li:organization:1'}}]) {
  assert.equal(await reviewLinkedInImageBytes({...opts,...change,fetchFile}),null);
 }
 assert.equal(await reviewLinkedInImageBytes({...opts,fetchFile:async()=>response(Uint8Array.from([...bytes,2]))}),null);
});
test('original reviewer reads persisted input and publisher holds the reviewed media plan before claiming a capability',()=>{
 const reviewer=readFileSync(new URL('../supabase/functions/bg-pre-publish-review/index.ts',import.meta.url),'utf8');
 const publisher=readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
 assert.match(reviewer,/IMAGE_REVIEW_SERVICE_AUTH_REQUIRED/);
 assert.match(reviewer,/manifest:artifact.generation_evidence\?\.linkedin_image_manifest/);
 assert.match(publisher,/linkedin_image_review:gate.linkedin_image_review/);
 assert.ok(publisher.indexOf("status:'image_reviewed_awaiting_transport'")<publisher.indexOf('capability=await issuePublishCapability'));
});

const source={recommendation_id:'source-1',run_date:runDate,target_channel:channel,status:'suggested',evidence:{
 linkedin_company_image:{contract:'LINKEDIN-APPROVED-SOURCE-IMAGE-v1',editorial_approved:true,content_rights_verified:true,mime_type:'image/png',sha256:hash}
}};
const intent={...companyImageIntent({source,runDate}),text_sha256:textHash};
const ctx={targetOrg:author,companyReadbackReady:true,apiKey:'fixture',accountId:'account-fixture',userId:'user-fixture'};
const uploadUrl='https://www.linkedin.com/dms-uploads/A123/uploaded-image/0?example=1';
const initialize=(url=uploadUrl)=>({status:200,data:{value:{image:urn,uploadUrl:url,uploadUrlExpiresAt:Date.now()+60_000}}});
const ready=(status='AVAILABLE')=>({status:200,data:{id:urn,owner:author,status}});
const makeResponse=value=>new Response(JSON.stringify(value));

test('only approved, rights-cleared current company source material becomes an image option',()=>{
 assert.equal(companyImageIntent({source,runDate}).media_sha256,hash);
 assert.equal(companyImageIntent({source:{...source,target_channel:'linkedin_personal'},runDate}),null);
 assert.equal(companyImageIntent({source:{...source,run_date:'2026-12-03'},runDate}),null);
 assert.equal(companyImageIntent({source:{...source,evidence:{linkedin_company_image:{...source.evidence.linkedin_company_image,content_rights_verified:false}}},runDate}),null);
});

test('original company owner uploads exact bytes once and hands the AVAILABLE image to the separate reviewer',async()=>{
 const progress=[];
 const calls=[];
 const receipt=await prepareCompanyImage({ctx,intent,storageBase:opts.storageBase,
  fetchFile:async()=>response(bytes),saveCheckpoint:async change=>{progress.push(change);return true;},
  fetchProxy:async(url,request)=>{
   assert.equal(url,'https://backend.composio.dev/api/v3.1/tools/execute/proxy');
   const args=JSON.parse(request.body);
   assert.equal(args.connected_account_id,ctx.accountId);
   assert.equal(args.user_id,ctx.userId);
   calls.push(args.method);
   if(args.method==='POST') {
    assert.equal(progress.at(-1).phase,'REGISTERING');
    assert.equal(args.body.initializeUploadRequest.owner,author);
    return makeResponse(initialize());
   }
   if(args.method==='PUT') {
    assert.equal(progress.at(-1).image_urn,urn);
    assert.equal(args.endpoint,uploadUrl);
    assert.deepEqual(Buffer.from(args.binary_body.base64,'base64'),Buffer.from(bytes));
    return makeResponse({status:201});
   }
   assert.ok(args.endpoint.endsWith(encodeURIComponent(urn)));
   return makeResponse(ready());
  }});
 assert.deepEqual(calls,['POST','PUT','GET']);
 assert.deepEqual(receipt,uploadReceipt);
 assert.equal((await reviewLinkedInImageBytes({...opts,uploadReceipt:receipt,fetchFile:async()=>response(bytes)})).approved,true);
});

test('a concurrent claim, wrong upload host or ambiguous registration never sends image bytes',async()=>{
 const args={ctx,intent,storageBase:opts.storageBase,fetchFile:async()=>response(bytes)};
 let puts=0;
 const fetchProxy=async(_url,request)=>{
  if(JSON.parse(request.body).method==='PUT') puts++;
  return makeResponse(initialize(uploadUrl.replace('www.linkedin.com','unrelated.example')));
 };
 assert.equal(await prepareCompanyImage({...args,saveCheckpoint:async()=>false,fetchProxy}),null);
 await assert.rejects(prepareCompanyImage({...args,saveCheckpoint:async()=>true,fetchProxy}),/UPLOAD_ENDPOINT_UNVERIFIED/);
 await assert.rejects(prepareCompanyImage({...args,checkpoint:{intent,phase:'REGISTERING'},saveCheckpoint:async()=>true,fetchProxy}),/REGISTRATION_RECONCILIATION_REQUIRED/);
 assert.equal(puts,0);
});

test('a known pending upload is reconciled by exact image ID before any permitted retry',async()=>{
 const checkpoint={intent,phase:'REGISTERED',image_urn:urn,attempt:1,upload_expires_at:Date.now()-1};
 const saved=[];
 const fetchProxy=async(_url,request)=>{
  assert.equal(JSON.parse(request.body).method,'GET');
  return makeResponse(ready('WAITING_UPLOAD'));
 };
 const args={ctx,intent,checkpoint,storageBase:opts.storageBase,saveCheckpoint:async change=>{saved.push(change);return true;},fetchProxy};
 assert.equal(await prepareCompanyImage(args),null);
 assert.deepEqual(saved,[{intent,phase:'READY_TO_REGISTER',attempt:2}]);
 assert.equal(await prepareCompanyImage({...args,checkpoint:{...checkpoint,attempt:2}}),null);
 assert.equal(saved.length,1);
 await assert.rejects(prepareCompanyImage({...args,intent:{...intent,text_sha256:'b'.repeat(64)}}),/PREPARATION_BINDING_CHANGED/);
});

test('the original editor freezes the selected handoff and original publisher keeps it out of text dispatch',()=>{
 const editor=readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url),'utf8');
 const publisher=readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
 assert.match(editor,/originalEditorialBrief\?\.format==='afbeelding'\?companyImageSource:null/);
 assert.match(editor,/linkedin_image_preparation_intent:companyImageForPreparation/);
 assert.match(publisher,/pendingCompanyImage&&!prepareOnly/);
 assert.match(publisher,/saveCheckpoint\(\{intent,phase:'AVAILABLE',image_urn:receipt.provider_image_urn\},receipt\)/);
 const approvedText=publisher.indexOf('gate.final_text_hash !== textHash');
 assert.ok(approvedText<publisher.indexOf('reason=await prepareCompanyImageHandoff'));
});

test('owned checklists bind an original PNG to a verified company topic and avoid recent confirmed reuse',()=>{
 const companySource={...source,recommendation_type:'source_backed_market_problem',topic_key:'Bedrijfsregisters',
  evidence:{source_backed:true}};
 const item=ownedCompanyCardIntent({source:companySource,runDate});
 const card=ownedCompanyCard(item);
 assert.equal(card.title,'Wie mag wat beslissen?');
 for (const [topic,id] of [['Bedrijfsregisters','mandaten'],['AFAS','koppelingen'],['AI en technologie','ai-praktijk']]) {
  const plan=ownedCompanyCardIntent({source:{...companySource,topic_key:topic},runDate});
  const image=Buffer.from(ownedCompanyCard(plan).png,'base64');
  assert.equal(plan.owned_card_id,id);
  assert.equal(image.readUInt32BE(16),1200);
  assert.equal(image.readUInt32BE(20),1350);
  assert.equal(createHash('sha256').update(image).digest('hex'),plan.media_sha256);
 }
 assert.equal(ownedCompanyCardIntent({source:{...companySource,topic_key:'Andere bron'},runDate}),null);
 assert.equal(ownedCompanyCardIntent({source:{...companySource,evidence:{source_backed:false}},runDate}),null);
 const actual={tenant_id:'canonical',channel,live_proven_at:'2026-12-03T08:00:00Z',external_id:'urn:li:share:21',evidence:{
  provider_truth_verified:true,transport_contract:'linkedin-composio-single-image-v1',provider_post_id:'urn:li:share:21',
  linkedin_image_upload_receipt:{uploaded_media_sha256:item.media_sha256,provider_image_urn:urn},
  linkedin_attachment_readback:{format:'IMAGE',asset_urns:[urn]}
 }};
 assert.equal(ownedCompanyCardIntent({source:companySource,runDate,obligations:[actual]}),null);
 assert.deepEqual(ownedCompanyCardIntent({source:companySource,runDate,obligations:[{...actual,live_proven_at:null}]}),item);
});

test('the existing publisher writes exact owned image bytes and never overwrites a stored asset',async()=>{
 const plan=ownedCompanyCardIntent({
  source:{...source,recommendation_type:'source_backed_market_problem',topic_key:'AFAS',evidence:{source_backed:true}},runDate
 });
 const cardBytes=Buffer.from(ownedCompanyCard(plan).png,'base64');
 const storage={from:bucket=>{
  assert.equal(bucket,'media');
  return {upload:async(path,bytes,options)=>{
   assert.equal(path,'linkedin-reviewed/'+plan.media_sha256+'.png');
   assert.deepEqual(Buffer.from(bytes),cardBytes);
   assert.deepEqual(options,{contentType:'image/png',upsert:false});
   return {error:{message:'already exists'}};
  }};
 }};
 await storeOwnedCompanyCard({storage,plan,storageBase:opts.storageBase,fetchFile:async()=>response(cardBytes)});
 await assert.rejects(storeOwnedCompanyCard({storage,plan,storageBase:opts.storageBase,fetchFile:async()=>response(bytes)}),/STORAGE_UNAVAILABLE/);
});
