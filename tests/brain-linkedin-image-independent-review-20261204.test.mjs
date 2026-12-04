import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { reviewLinkedInImageBytes } from '../supabase/functions/_shared/linkedin-image-independent-review.mjs';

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
