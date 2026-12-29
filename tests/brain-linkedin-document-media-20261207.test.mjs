import test from 'node:test';
import assert from 'node:assert/strict';
import {approvedLinkedInDocument,linkedInDocumentReadbackMatches,prepareLinkedInDocument,
  publishPreparedLinkedInDocument,readVerifiedLinkedInDocumentBytes,reviewLinkedInDocumentBytes} from '../supabase/functions/_shared/linkedin-document-media.mjs';

// Synthetic unpublished company copy; real five-page PDF generated with pdf-lib@1.17.1. These builtin-only
// tests exercise byte binding and transport uncertainty; they do not fake a PDF renderer.
const fixture={"synthetic_fixture":true,"fixture_purpose":"Unpublished regression copy for company problem/dilemma framing","body":"Een klant wacht op antwoord. De aanvraag ligt tussen twee collega’s.\n\nDe ondernemer wil sneller opvolgen, terwijl het team de dagelijkse aanvragen blijft verwerken. Waar begin je?\n\nVolg eerst één aanvraag. Wie ontvangt die, wie neemt een beslissing en wie controleert of het antwoord is verstuurd?\n\nLeg voor die ene overdracht vast wie verantwoordelijk is en welke informatie meegaat. Zo ontstaat een concreet verbeterpunt dat het team kan beoordelen.\n\nWaar blijft een aanvraag in jouw bedrijf het vaakst wachten: bij de intake, de beslissing of de opvolging?","runDate":"2026-12-07","channel":"linkedin_company","channelId":"6a70381699afb44349f0fb36","rendered":{"title":"Een klant wacht op antwoord. De aanvraag ligt tussen twee collega’s.","page_count":5,"template_version":"LINKEDIN-APPROVED-COPY-PDF-v1","final_text_hash":"364d0d119e9957789e22681bfa8e6ff5faee897a3fad1e1ab141f3c151e2912c","final_media_sha256":"faeb9dacd3f562929c70e6c09324a9fe02f47b19a8262bb4944da275d757bd97"},"manifest":{"contract":"LINKEDIN-DOCUMENT-MANIFEST-v1","run_date":"2026-12-07","channel":"linkedin_company","channel_id":"6a70381699afb44349f0fb36","final_text_hash":"364d0d119e9957789e22681bfa8e6ff5faee897a3fad1e1ab141f3c151e2912c","final_media_sha256":"faeb9dacd3f562929c70e6c09324a9fe02f47b19a8262bb4944da275d757bd97","mime_type":"application/pdf","provider_document_urn":"urn:li:document:Document123","author_urn":"urn:li:organization:18234216","title":"Een klant wacht op antwoord. De aanvraag ligt tussen twee collega’s.","page_count":5,"template_version":"LINKEDIN-APPROVED-COPY-PDF-v1","source_id":"verified-source-1","source_revision":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"},"intent":{"contract":"LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1","run_date":"2026-12-07","channel":"linkedin_company","source_id":"verified-source-1","source_revision":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","final_text_hash":"364d0d119e9957789e22681bfa8e6ff5faee897a3fad1e1ab141f3c151e2912c","template_version":"LINKEDIN-APPROVED-COPY-PDF-v1","editorial_format":"carrousel"},"uploadReceipt":{"contract":"LINKEDIN-VERIFIED-DOCUMENT-UPLOAD-v1","owner":"powerhouse-social-publisher","status":"AVAILABLE","run_date":"2026-12-07","channel":"linkedin_company","provider_document_urn":"urn:li:document:Document123","author_urn":"urn:li:organization:18234216","uploaded_media_sha256":"faeb9dacd3f562929c70e6c09324a9fe02f47b19a8262bb4944da275d757bd97"},"pdf_base64":"JVBERi0xLjcKJYGBgYEKCjEgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFsgNiAwIFIgOCAwIFIgMTAgMCBSIDEyIDAgUiAxNCAwIFIgXQovQ291bnQgNQo+PgplbmRvYmoKCjIgMCBvYmoKPDwKL1R5cGUgL0NhdGFsb2cKL1BhZ2VzIDEgMCBSCj4+CmVuZG9iagoKMyAwIG9iago8PAovUHJvZHVjZXIgPEZFRkYwMDcwMDA2NDAwNjYwMDJEMDA2QzAwNjkwMDYyMDA0MDAwMzEwMDJFMDAzMTAwMzcwMDJFMDAzMT4KL01vZERhdGUgKEQ6MjAyNjEyMDcwMDAwMDBaKQovQ3JlYXRvciA8RkVGRjAwNEMwMDQ5MDA0RTAwNEIwMDQ1MDA0NDAwNDkwMDRFMDAyRDAwNDEwMDUwMDA1MDAwNTIwMDRGMDA1NjAwNDUwMDQ0MDAyRDAwNDMwMDRGMDA1MDAwNTkwMDJEMDA1MDAwNDQwMDQ2MDAyRDAwNzYwMDMxPgovQ3JlYXRpb25EYXRlIChEOjIwMjYxMjA3MDAwMDAwWikKL1RpdGxlIDxGRUZGMDA0NTAwNjUwMDZFMDAyMDAwNkIwMDZDMDA2MTAwNkUwMDc0MDAyMDAwNzcwMDYxMDA2MzAwNjgwMDc0MDAyMDAwNkYwMDcwMDAyMDAwNjEwMDZFMDA3NDAwNzcwMDZGMDA2RjAwNzIwMDY0MDAyRTAwMjAwMDQ0MDA2NTAwMjAwMDYxMDA2MTAwNkUwMDc2MDA3MjAwNjEwMDYxMDA2NzAwMjAwMDZDMDA2OTAwNjcwMDc0MDAyMDAwNzQwMDc1MDA3MzAwNzMwMDY1MDA2RTAwMjAwMDc0MDA3NzAwNjUwMDY1MDAyMDAwNjMwMDZGMDA2QzAwNkMwMDY1MDA2NzAwNjEyMDE5MDA3MzAwMkU+Ci9TdWJqZWN0IDxGRUZGMDA0QzAwNDkwMDRFMDA0QjAwNDUwMDQ0MDA0OTAwNEUwMDJEMDA0MTAwNTAwMDUwMDA1MjAwNEYwMDU2MDA0NTAwNDQwMDJEMDA0MzAwNEYwMDUwMDA1OTAwMkQwMDUwMDA0NDAwNDYwMDJEMDA3NjAwMzEwMDdDMDA2QzAwNjkwMDZFMDA2QjAwNjUwMDY0MDA2OTAwNkUwMDVGMDA2MzAwNkYwMDZEMDA3MDAwNjEwMDZFMDA3OTAwN0MwMDMyMDAzMDAwMzIwMDM2MDAyRDAwMzEwMDMyMDAyRDAwMzAwMDM3MDA3QzAwMzMwMDM2MDAzNDAwNjQwMDMwMDA2NDAwMzEwMDMxMDAzOTAwNjUwMDM5MDAzOTAwMzUwMDM3MDAzNzAwMzgwMDM5MDA2NTAwMzIwMDMyMDAzNjAwMzgwMDMxMDA2MjAwNjYwMDYxMDAzODAwNjUwMDM2MDA2NjAwNjYwMDM1MDA2NjAwNjEwMDY1MDA2NTAwMzgwMDM5MDAzNzAwNjEwMDMzMDA2NjAwNjEwMDY0MDAzMTAwNjUwMDMxMDA2MTAwNjIwMDMxMDAzNDAwMzEwMDY2MDAzMzAwNjMwMDMxMDAzNTAwMzEwMDY1MDAzMjAwMzkwMDMxMDAzMjAwNjM+Cj4+CmVuZG9iagoKNCAwIG9iago8PAovVHlwZSAvRm9udAovU3VidHlwZSAvVHlwZTEKL0Jhc2VGb250IC9IZWx2ZXRpY2EKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCgo1IDAgb2JqCjw8Ci9UeXBlIC9Gb250Ci9TdWJ0eXBlIC9UeXBlMQovQmFzZUZvbnQgL0hlbHZldGljYS1Cb2xkCi9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nCj4+CmVuZG9iagoKNiAwIG9iago8PAovVHlwZSAvUGFnZQovUGFyZW50IDEgMCBSCi9SZXNvdXJjZXMgPDwKL0ZvbnQgPDwKL0hlbHZldGljYS1Cb2xkLTcwOTg0ODA3ODkgNSAwIFIKL0hlbHZldGljYS1Cb2xkLTk3NDI2ODI1NjggNSAwIFIKL0hlbHZldGljYS1Cb2xkLTIwMDA4MDU5ODYgNSAwIFIKL0hlbHZldGljYS05NzUwNDY5MjA3IDQgMCBSCj4+Ci9YT2JqZWN0IDw8Cj4+Ci9FeHRHU3RhdGUgPDwKPj4KPj4KL01lZGlhQm94IFsgMCAwIDEwODAgMTM1MCBdCi9Bbm5vdHMgWyBdCi9Db250ZW50cyBbIDcgMCBSIF0KPj4KZW5kb2JqCgo3IDAgb2JqCjw8Ci9GaWx0ZXIgL0ZsYXRlRGVjb2RlCi9MZW5ndGggMjk0Cj4+CnN0cmVhbQp4nJWSTUvEMBCG7/kVcxa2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"};

const bytes=Uint8Array.from(Buffer.from(fixture.pdf_base64,'base64'));
const manifest=fixture.manifest;
const author=manifest.author_urn;
const ctx={apiKey:'local-test-key',accountId:'original-account',userId:'original-user',authorUrn:author};
const intent={...fixture.intent,text_sha256:manifest.final_text_hash,media_sha256:manifest.final_media_sha256,mime_type:'application/pdf',author_urn:author};
const actor={account_id:ctx.accountId,user_id:ctx.userId,author_urn:author};
const receipt={contract:'LINKEDIN-INDEPENDENT-DOCUMENT-REVIEW-v1',approved:true,
 exact_file_bytes_verified:true,rendered_from_approved_copy:true,approved_manifest:{...manifest}};
const response=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
const registered=(phase='REGISTERED')=>({intent:{...intent},actor:{...actor},attempt:1,phase,document_urn:manifest.provider_document_urn});
const ready=(status='AVAILABLE')=>response({status:200,data:{id:manifest.provider_document_urn,owner:author,status}});
const initialized=(url='https://www.linkedin.com/dms-uploads/OtherOpaqueId/ads-uploadedDocument/0?ut=provider-signature')=>response({status:200,data:{value:{document:manifest.provider_document_urn,uploadUrl:url,uploadUrlExpiresAt:Date.now()+60000}}});

// A supplied/forged metadata label cannot replace independent file/source review.
test('document approval binds every exact manifest field and independent proof flag',()=>{
 assert.deepEqual(approvedLinkedInDocument(receipt,manifest,manifest.final_text_hash),manifest);
 const changes={title:'Changed title',page_count:3,source_id:'different-source',source_revision:'c'.repeat(64),
  final_text_hash:'d'.repeat(64),final_media_sha256:'e'.repeat(64),channel_id:'other-channel',
  run_date:'2026-12-08',channel:'linkedin_personal',mime_type:'image/png',
  provider_document_urn:'urn:li:document:OtherDocument',author_urn:'urn:li:organization:99',
  template_version:'unreviewed-template',contract:'unreviewed-manifest'};
 for(const [key,value] of Object.entries(changes))
  assert.equal(approvedLinkedInDocument(receipt,{...manifest,[key]:value},manifest.final_text_hash),null,key);
 for(const key of ['approved','exact_file_bytes_verified','rendered_from_approved_copy'])
  assert.equal(approvedLinkedInDocument({...receipt,[key]:false},manifest,manifest.final_text_hash),null,key);
 assert.equal(approvedLinkedInDocument(receipt,manifest,'f'.repeat(64)),null);
});

test('document readback requires the exact published single document attachment',()=>{
 const post={lifecycleState:'PUBLISHED',content:{media:{id:manifest.provider_document_urn,title:manifest.title}}};
 assert.equal(linkedInDocumentReadbackMatches(post,manifest.provider_document_urn),true);
 assert.equal(linkedInDocumentReadbackMatches(post,''),true);
 for(const bad of [{...post,lifecycleState:'DRAFT'},{lifecycleState:'PUBLISHED'},
  {...post,content:{media:{id:'urn:li:document:Other'}}},
  {...post,content:{media:{id:'urn:li:image:Image123'}}},
  {...post,content:{...post.content,multiImage:{images:[]}}}])
  assert.equal(linkedInDocumentReadbackMatches(bad,manifest.provider_document_urn),false);
});

test('independent stored PDF read checks exact digest, MIME, HTTPS, size and fixed bucket path',async()=>{
 let calls=0;
 const args={storageBase:'https://adhjwmvyoixzjtmiroln.supabase.co',sha:manifest.final_media_sha256,
  fetchFile:async(url,options)=>{calls++;assert.equal(url.pathname,'/storage/v1/object/public/linkedin-documents/'+manifest.final_media_sha256+'.pdf');assert.equal(options.redirect,'error');return new Response(bytes,{headers:{'content-type':'application/pdf'}})}};
 assert.deepEqual(await readVerifiedLinkedInDocumentBytes(args),bytes);
 assert.equal(await readVerifiedLinkedInDocumentBytes({...args,sha:'../wrong'}),null);
 assert.equal(await readVerifiedLinkedInDocumentBytes({...args,storageBase:'http://example.test'}),null);
 assert.equal(calls,1);
 assert.equal(await readVerifiedLinkedInDocumentBytes({...args,fetchFile:async()=>new Response(bytes,{headers:{'content-type':'image/png'}})}),null);
 const corrupt=bytes.slice();corrupt[150]^=1;
 assert.equal(await readVerifiedLinkedInDocumentBytes({...args,fetchFile:async()=>new Response(corrupt,{headers:{'content-type':'application/pdf'}})}),null);
 assert.equal(await readVerifiedLinkedInDocumentBytes({...args,fetchFile:async()=>new Response(new Uint8Array(8*1024*1024+1),{headers:{'content-type':'application/pdf'}})}),null);
});

test('review denies source or author mismatch before fetching any file',async()=>{
 let calls=0;
 const args={manifest,uploadReceipt:fixture.uploadReceipt,body:fixture.body,intent:fixture.intent,
  runDate:fixture.runDate,channel:fixture.channel,channelId:fixture.channelId,
  storageBase:'https://adhjwmvyoixzjtmiroln.supabase.co',fetchFile:async()=>{calls++;throw new Error('must not fetch')}};
 assert.equal((await reviewLinkedInDocumentBytes({...args,intent:{...fixture.intent,source_revision:'c'.repeat(64)}})).approved,false);
 assert.equal((await reviewLinkedInDocumentBytes({...args,uploadReceipt:{...fixture.uploadReceipt,author_urn:'urn:li:person:Other'}})).approved,false);
 assert.equal(calls,0);
});

test('document registration and binary upload persist original actor checkpoints before side effects',async()=>{
 const checkpoints=[],calls=[];
 const fetchProxy=async(url,options)=>{
  assert.equal(url,'https://backend.composio.dev/api/v3.1/tools/execute/proxy');
  assert.equal(options.redirect,'error');
  const request=JSON.parse(options.body);calls.push(request);
  assert.equal(request.connected_account_id,ctx.accountId);assert.equal(request.user_id,ctx.userId);
  assert.equal(request.parameters.find(p=>p.name==='Linkedin-Version').value,'202611');
  if(calls.length===1){assert.equal(checkpoints.at(-1).phase,'REGISTERING');assert.deepEqual(request.body,{initializeUploadRequest:{owner:author}});return initialized()}
  if(calls.length===2){assert.equal(checkpoints.at(-1).phase,'REGISTERED');assert.equal(request.method,'PUT');assert.deepEqual(Buffer.from(request.binary_body.base64,'base64'),Buffer.from(bytes));return response({status:201})}
  assert.equal(request.method,'GET');assert.equal(checkpoints.at(-1).phase,'UPLOADED');return ready();
 };
 const result=await prepareLinkedInDocument({ctx,intent,bytes,fetchProxy,saveCheckpoint:async cp=>{checkpoints.push(structuredClone(cp));return true}});
 assert.deepEqual(result,fixture.uploadReceipt);
 assert.deepEqual(checkpoints.map(c=>c.phase),['REGISTERING','REGISTERED','UPLOADED','AVAILABLE']);
 assert.ok(checkpoints.every(c=>c.actor.account_id===ctx.accountId&&c.actor.user_id===ctx.userId));
 assert.equal(calls.length,3);
});

test('a lost registration acknowledgement is not repeated on the next attempt',async()=>{
 let checkpoint,calls=0;
 const args={ctx,intent,bytes,saveCheckpoint:async cp=>{checkpoint=cp;return true},fetchProxy:async()=>{calls++;throw new Error('timeout after sending initialize')}};
 await assert.rejects(prepareLinkedInDocument(args),/timeout/);
 assert.equal(checkpoint.phase,'REGISTERING');
 await assert.rejects(prepareLinkedInDocument({...args,checkpoint}),/RECONCILIATION_REQUIRED/);
 assert.equal(calls,1);
});

test('a lost binary upload acknowledgement resumes with GET only and waits for processing',async()=>{
 let checkpoint;const methods=[];
 const saveCheckpoint=async cp=>{checkpoint=cp;return true};
 await assert.rejects(prepareLinkedInDocument({ctx,intent,bytes,saveCheckpoint,fetchProxy:async(url,options)=>{
  const req=JSON.parse(options.body);methods.push(req.method);
  if(req.method==='POST')return initialized();
  throw new Error('upload result unknown');
 }}),/upload result unknown/);
 assert.equal(checkpoint.phase,'REGISTERED');
 assert.equal(await prepareLinkedInDocument({ctx,intent,bytes,checkpoint,saveCheckpoint,fetchProxy:async(url,options)=>{
  const req=JSON.parse(options.body);methods.push(req.method);assert.equal(req.method,'GET');return ready('PROCESSING');
 }}),null);
 const actual=await prepareLinkedInDocument({ctx,intent,bytes,checkpoint,saveCheckpoint,fetchProxy:async(url,options)=>{
  const req=JSON.parse(options.body);methods.push(req.method);assert.equal(req.method,'GET');return ready();
 }});
 assert.equal(actual.provider_document_urn,manifest.provider_document_urn);
 assert.deepEqual(methods,['POST','PUT','GET','GET']);
});

test('changed actor, approved body or binary cannot resume another upload checkpoint',async()=>{
 let calls=0;const args={ctx,intent,bytes,checkpoint:registered(),saveCheckpoint:async()=>true,fetchProxy:async()=>{calls++;return ready()}};
 await assert.rejects(prepareLinkedInDocument({...args,ctx:{...ctx,accountId:'another-account'}}),/BINDING_CHANGED/);
 await assert.rejects(prepareLinkedInDocument({...args,intent:{...intent,source_revision:'c'.repeat(64)}}),/BINDING_CHANGED/);
 const corrupt=bytes.slice();corrupt[150]^=1;
 await assert.rejects(prepareLinkedInDocument({...args,bytes:corrupt}),/SOURCE_BYTES_MISMATCH/);
 await assert.rejects(prepareLinkedInDocument({...args,ctx:{...ctx,authorUrn:'urn:li:organization:99'}}),/BINDING_REQUIRED/);
 assert.equal(calls,0);
});

test('failed checkpoint storage prevents the next provider side effect',async()=>{
 let calls=0;
 assert.equal(await prepareLinkedInDocument({ctx,intent,bytes,saveCheckpoint:async()=>false,fetchProxy:async()=>{calls++;return initialized()}}),null);
 assert.equal(calls,0);
 assert.equal(await prepareLinkedInDocument({ctx,intent,bytes,saveCheckpoint:async cp=>cp.phase==='REGISTERING',fetchProxy:async()=>{calls++;return initialized()}}),null);
 assert.equal(calls,1,'registration only; binary upload was not attempted');
});

test('untrusted upload endpoints are rejected and the known registration is preserved',async()=>{
 for(const endpoint of ['https://evil.example/dms-uploads/id/ads-uploadedDocument/0',
  'http://www.linkedin.com/dms-uploads/id/ads-uploadedDocument/0',
  'https://user@www.linkedin.com/dms-uploads/id/ads-uploadedDocument/0',
  'https://www.linkedin.com/dms-uploads/id/uploaded-image/0',
  'https://www.linkedin.com/dms-uploads/id/ads-uploadedDocument/0#fragment']){
  let calls=0,checkpoint;
  await assert.rejects(prepareLinkedInDocument({ctx,intent,bytes,saveCheckpoint:async cp=>{checkpoint=cp;return true},fetchProxy:async()=>{calls++;return initialized(endpoint)}}),/UPLOAD_ENDPOINT_UNVERIFIED/);
  assert.equal(calls,1);assert.equal(checkpoint.document_urn,manifest.provider_document_urn);
 }
});

test('provider document readback must match owner, ID and an explicit available status',async()=>{
 for(const data of [{id:manifest.provider_document_urn,owner:'urn:li:organization:99',status:'AVAILABLE'},
  {id:'urn:li:document:Other',owner:author,status:'AVAILABLE'},
  {id:manifest.provider_document_urn,owner:author,status:'UNKNOWN'},
  {id:manifest.provider_document_urn,owner:author,status:'PROCESSING_FAILED'}]){
  await assert.rejects(prepareLinkedInDocument({ctx,intent,bytes,checkpoint:registered(),saveCheckpoint:async()=>true,fetchProxy:async()=>response({status:200,data})}));
 }
});

test('document create sends the exact approved body, title, author and document ID once',async()=>{
 let calls=0;
 const id=await publishPreparedLinkedInDocument({apiKey:ctx.apiKey,accountId:ctx.accountId,userId:ctx.userId,
  author,commentary:fixture.body,document:manifest,fetchProxy:async(url,options)=>{
   calls++;const req=JSON.parse(options.body);
   assert.equal(req.method,'POST');assert.equal(req.endpoint,'https://api.linkedin.com/rest/posts');
   assert.equal(req.body.commentary,fixture.body);assert.equal(req.body.author,author);
   assert.deepEqual(req.body.content,{media:{id:manifest.provider_document_urn,title:manifest.title}});
   return response({status:201,headers:{'X-RestLi-Id':'urn:li:share:7535600263328583680'}});
  }});
 assert.equal(id,'urn:li:share:7535600263328583680');assert.equal(calls,1);
 await assert.rejects(publishPreparedLinkedInDocument({apiKey:ctx.apiKey,accountId:ctx.accountId,userId:ctx.userId,
  author,commentary:fixture.body+' extra',document:manifest,fetchProxy:async()=>{calls++;return response({status:201})}}),/BINDING_REQUIRED/);
 assert.equal(calls,1,'body drift is rejected before create');
});

test('ambiguous successful create without a valid post receipt is surfaced and never retried',async()=>{
 let calls=0;
 await assert.rejects(publishPreparedLinkedInDocument({apiKey:ctx.apiKey,accountId:ctx.accountId,userId:ctx.userId,
  author,commentary:fixture.body,document:manifest,fetchProxy:async()=>{calls++;return response({status:201,headers:{}})}}),/CREATE_RECEIPT_UNVERIFIED/);
 assert.equal(calls,1);
});


test('expired known WAITING_UPLOAD permits one original-owner recovery and preserves the actor',async()=>{
 let checkpoint={...registered(),upload_expires_at:Date.now()-1};const methods=[];
 const saveCheckpoint=async cp=>{checkpoint=structuredClone(cp);return true};
 const result=await prepareLinkedInDocument({ctx,intent,bytes,checkpoint,saveCheckpoint,fetchProxy:async(url,options)=>{
  const req=JSON.parse(options.body);methods.push(req.method);assert.equal(req.method,'GET');return ready('WAITING_UPLOAD');
 }});
 assert.equal(result,null);assert.equal(checkpoint.phase,'READY_TO_REGISTER');assert.equal(checkpoint.attempt,2);
 assert.equal(checkpoint.supersedes_document_urn,manifest.provider_document_urn);assert.deepEqual(checkpoint.actor,actor);
 assert.equal(checkpoint.recovery_evidence.author_urn,author);
 let step=0;
 const recovered=await prepareLinkedInDocument({ctx,intent,bytes,checkpoint,saveCheckpoint,fetchProxy:async(url,options)=>{
  const req=JSON.parse(options.body);methods.push(req.method);step++;
  if(step===1)return initialized();if(step===2)return response({status:201});return ready();
 }});
 assert.equal(recovered.provider_document_urn,manifest.provider_document_urn);
 assert.deepEqual(methods,['GET','POST','PUT','GET']);assert.equal(checkpoint.attempt,2);
 assert.equal(checkpoint.recovery_evidence.status,'WAITING_UPLOAD','original exact recovery proof survives the available checkpoint');
});

test('a second expired upload, unknown expiry, or an available asset never causes another registration',async()=>{
 for(const source of [{...registered(),attempt:2,upload_expires_at:Date.now()-1},
  {...registered(),upload_expires_at:Date.now()+60000},registered(),
  {...registered('UPLOADED'),upload_expires_at:Date.now()-1}]){
  let saves=0,calls=0;
  const result=await prepareLinkedInDocument({ctx,intent,bytes,checkpoint:source,saveCheckpoint:async()=>{saves++;return true},fetchProxy:async(url,options)=>{
   calls++;assert.equal(JSON.parse(options.body).method,'GET');return ready('WAITING_UPLOAD');
  }});
  assert.equal(result,null);assert.equal(saves,0);assert.equal(calls,1);
 }
 let phase;
 await prepareLinkedInDocument({ctx,intent,bytes,checkpoint:{...registered(),upload_expires_at:Date.now()-1},
  saveCheckpoint:async cp=>{phase=cp.phase;return true},fetchProxy:async(url,options)=>{assert.equal(JSON.parse(options.body).method,'GET');return ready()}});
 assert.equal(phase,'AVAILABLE');
});


test('attempt two cannot register from a missing or altered exact recovery proof',async()=>{
 let calls=0;
 for(const source of [{...registered('READY_TO_REGISTER'),attempt:2},
  {...registered('READY_TO_REGISTER'),attempt:2,supersedes_document_urn:manifest.provider_document_urn,
   recovery_evidence:{status:'WAITING_UPLOAD',document_urn:manifest.provider_document_urn,author_urn:'urn:li:organization:99',expired_upload_at:Date.now()-1}}]){
  await assert.rejects(prepareLinkedInDocument({ctx,intent,bytes,checkpoint:source,saveCheckpoint:async()=>true,fetchProxy:async()=>{calls++;return initialized()}}),/RECOVERY_PROOF_REQUIRED/);
 }
 assert.equal(calls,0);
});


test('temporary storage429/503 remains retryable while404 and content mismatches stay rejected',async()=>{
 for(const status of [429,503]){
  const fetchFile=async()=>new Response('temporarily unavailable',{status});
  await assert.rejects(readVerifiedLinkedInDocumentBytes({storageBase:'https://adhjwmvyoixzjtmiroln.supabase.co',sha:manifest.final_media_sha256,fetchFile}),/STORAGE_TEMPORARILY_UNAVAILABLE/);
  const review=await reviewLinkedInDocumentBytes({manifest,uploadReceipt:fixture.uploadReceipt,body:fixture.body,intent:fixture.intent,
   runDate:fixture.runDate,channel:fixture.channel,channelId:fixture.channelId,
   storageBase:'https://adhjwmvyoixzjtmiroln.supabase.co',fetchFile});
  assert.equal(review.approved,false);assert.equal(review.reason,'DOCUMENT_INDEPENDENT_REVIEW_UNAVAILABLE');
 }
 assert.equal(await readVerifiedLinkedInDocumentBytes({storageBase:'https://adhjwmvyoixzjtmiroln.supabase.co',sha:manifest.final_media_sha256,fetchFile:async()=>new Response('missing',{status:404})}),null);
 let calls=0;
 const changed=await reviewLinkedInDocumentBytes({manifest,uploadReceipt:fixture.uploadReceipt,body:fixture.body+' gewijzigd',intent:fixture.intent,
  runDate:fixture.runDate,channel:fixture.channel,channelId:fixture.channelId,storageBase:'https://adhjwmvyoixzjtmiroln.supabase.co',fetchFile:async()=>{calls++;return new Response('unavailable',{status:503})}});
 assert.equal(changed.reason,'DOCUMENT_APPROVED_TEXT_HASH_MISMATCH');assert.equal(calls,0);
});

test('the live upload address is accepted only for the exact registered document',async()=>{
 const id=manifest.provider_document_urn.split(':').at(-1),live=doc=>`https://www.linkedin.com/dms-uploads/sp/v2/${doc}/ads-uploadedDocument/B4E-opaque_1/0?ca=x&ut=y`;
 const methods=[];let step=0;
 const result=await prepareLinkedInDocument({ctx,intent,bytes,saveCheckpoint:async()=>true,fetchProxy:async(url,options)=>{
  const req=JSON.parse(options.body);methods.push(req.method);step++;
  if(step===1)return initialized(live(id));if(step===2){assert.equal(req.endpoint,live(id));return response({status:201});}return ready();
 }});
 assert.equal(result.provider_document_urn,manifest.provider_document_urn);assert.deepEqual(methods,['POST','PUT','GET']);
 for(const bad of [live('OtherDocument'),live(id).replace('/0?','/1?'),live(id).replace('/B4E','/x/B4E'),live(id).replace('www.linkedin.com','evil.example')]){
  let calls=0;
  await assert.rejects(prepareLinkedInDocument({ctx,intent,bytes,saveCheckpoint:async()=>true,fetchProxy:async()=>{calls++;return initialized(bad)}}),/ENDPOINT_UNVERIFIED/);
  assert.equal(calls,1);
 }
});

test('a rejected address was never used, so exactly one new registration may follow',async()=>{
 let checkpoint;const saveCheckpoint=async cp=>{checkpoint=structuredClone(cp);return true},methods=[];
 const bad='https://www.linkedin.com/dms-uploads/id/uploaded-image/0';
 const run=replies=>prepareLinkedInDocument({ctx,intent,bytes,checkpoint,saveCheckpoint,fetchProxy:async(url,options)=>{methods.push(JSON.parse(options.body).method);return replies.shift();}});
 await assert.rejects(run([initialized(bad)]),/ENDPOINT_UNVERIFIED/);
 assert.equal(checkpoint.upload_endpoint_rejected,true);
 assert.equal(await run([ready('WAITING_UPLOAD')]),null);
 assert.equal(checkpoint.phase,'READY_TO_REGISTER');assert.equal(checkpoint.attempt,2);
 await assert.rejects(run([initialized(bad)]),/ENDPOINT_UNVERIFIED/);
 assert.equal(await run([ready('WAITING_UPLOAD')]),null);
 assert.equal(checkpoint.phase,'REGISTERED','no third registration');
 assert.deepEqual(methods,['POST','GET','POST','GET']);
});
