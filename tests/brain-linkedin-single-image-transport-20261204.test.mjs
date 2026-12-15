import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { approvedLinkedInImage, linkedInImageReadbackMatches, publishPreparedLinkedInImage } from '../supabase/functions/_shared/linkedin-single-image-transport.mjs';

const author='urn:li:organization:18234216', urn='urn:li:image:A123', post='urn:li:share:111', textHash='a'.repeat(64);
const image={contract:'LINKEDIN-SINGLE-IMAGE-MANIFEST-v1',final_text_hash:textHash,final_media_sha256:'b'.repeat(64),provider_image_urn:urn,author_urn:author};
const receipt={contract:'LINKEDIN-INDEPENDENT-IMAGE-REVIEW-v1',approved:true,exact_file_bytes_verified:true,approved_manifest:image};

test('exact approval binds the image and does not allow author or digest changes',()=>{
 assert.equal(approvedLinkedInImage(receipt,image,textHash),image);
 assert.equal(approvedLinkedInImage(receipt,{...image,author_urn:'urn:li:person:X'},textHash),null);
 assert.equal(approvedLinkedInImage(receipt,{...image,final_media_sha256:'c'.repeat(64)},textHash),null);
});
test('send the approved image id with exact account and never retry an ambiguous create',async()=>{
 const base={apiKey:'fixture',accountId:'account-fixture',userId:'user-fixture',author,commentary:'Kopij.',image};
 let tries=0;
 const actual=await publishPreparedLinkedInImage({...base,fetchProxy:async(url,request)=>{
  assert.equal(url,'https://backend.composio.dev/api/v3.1/tools/execute/proxy');
  const args=JSON.parse(request.body);
  assert.equal(args.connected_account_id,base.accountId);assert.equal(args.user_id,base.userId);
  assert.equal(args.endpoint,'https://api.linkedin.com/rest/posts');assert.equal(args.body.author,author);
  assert.equal(args.body.content.media.id,urn);assert.equal(request.redirect,'error');
  return new Response(JSON.stringify({status:201,headers:{'X-RestLi-Id':post}}));
 }});
 assert.equal(actual,post);
 await assert.rejects(publishPreparedLinkedInImage({...base,fetchProxy:async()=>{tries++;return new Response(JSON.stringify({status:201,headers:{}}));}}),/CREATE_RECEIPT_UNVERIFIED/);
 assert.equal(tries,1);
 for (const status of [403,410]) {
  const denied=new Response('{}',{status});
  await assert.rejects(publishPreparedLinkedInImage({...base,fetchProxy:async()=>{tries++;return denied;}}),/CREATE_RECEIPT_UNVERIFIED/);
 }
 assert.equal(tries,3);
});
test('media success requires an exact single image attachment',()=>{
 const rb=id=>({lifecycleState:'PUBLISHED',content:{media:{id}}});
 assert.equal(linkedInImageReadbackMatches(rb(urn),urn),true);
 assert.equal(linkedInImageReadbackMatches(rb('urn:li:image:Different'),urn),false);
 assert.equal(linkedInImageReadbackMatches({lifecycleState:'PUBLISHED'},urn),false);
 assert.equal(linkedInImageReadbackMatches(null,''),true);
});
test('both normal and reconciliation flows carry the expected image and digest',()=>{
 const source=readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
 assert.equal(source.match(/postUrn=await publishPreparedLinkedInImage/g)?.length,2);
 assert.equal(source.match(/clean\(artifact\?\.body\),expectedImageUrn\)/g)?.length,2);
 assert.match(source,/clean\(linkedinImage\?\.final_media_sha256\)/);
 assert.match(source,/const independentPublicProof=!expectedImageUrn/);
 const routed = source.indexOf('await publishLinkedInCompanyViaComposio(db,art,linkedinImage)');
 const consumed = source.lastIndexOf('await consumePublishCapability',routed);
 assert.ok(consumed>=0 && routed>consumed);
});
