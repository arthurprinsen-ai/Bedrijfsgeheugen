import {readLinkedInPostAttachments} from './linkedin-post-attachment-readback.mjs';

export const LINKEDIN_IMAGE_TRANSPORT = 'linkedin-composio-single-image-v1';
const imageUrn = /^urn:li:image:[A-Za-z0-9_-]+$/;
const postUrn = /^urn:li:(?:share|ugcPost):[A-Za-z0-9_-]+$/;
const sha256 = /^[a-f0-9]{64}$/;

export function approvedLinkedInImage(receipt, manifest, textHash) {
  const approved = receipt?.approved_manifest;
  if (receipt?.contract !== 'LINKEDIN-INDEPENDENT-IMAGE-REVIEW-v1' || receipt.approved !== true
    || receipt.exact_file_bytes_verified !== true || !approved || !manifest
    || approved.contract !== 'LINKEDIN-SINGLE-IMAGE-MANIFEST-v1' || approved.final_text_hash !== textHash
    || !sha256.test(approved.final_media_sha256) || !imageUrn.test(approved.provider_image_urn)
    || ['contract','run_date','channel','channel_id','final_text_hash','final_media_sha256','mime_type','provider_image_urn','author_urn']
      .some(key=>approved[key]!==manifest[key])) return null;
  return approved;
}

export function linkedInImageReadbackMatches(post, expectedImageUrn) {
  if (expectedImageUrn === '') return true;
  if (!imageUrn.test(expectedImageUrn)) return false;
  const attachment = readLinkedInPostAttachments(post);
  return attachment.format==='IMAGE' && attachment.asset_urns.length===1 && attachment.asset_urns[0]===expectedImageUrn;
}

export async function publishPreparedLinkedInImage({apiKey,accountId,userId,author,commentary,image,fetchProxy=fetch}) {
  if (!apiKey || !accountId || !userId || !commentary || image?.author_urn!==author || !imageUrn.test(image?.provider_image_urn))
    throw new Error('LINKEDIN_IMAGE_TRANSPORT_BINDING_REQUIRED');
  const response = await fetchProxy('https://backend.composio.dev/api/v3.1/tools/execute/proxy',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{'content-type':'application/json','x-api-key':apiKey},
    body:JSON.stringify({
      connected_account_id:accountId,user_id:userId,endpoint:'https://api.linkedin.com/rest/posts',method:'POST',
      parameters:[
        {type:'header',name:'Linkedin-Version',value:'202611'},
        {type:'header',name:'X-Restli-Protocol-Version',value:'2.0.0'},
        {type:'header',name:'Content-Type',value:'application/json'}
      ],
      body:{author,commentary,visibility:'PUBLIC',lifecycleState:'PUBLISHED',
        distribution:{feedDistribution:'MAIN_FEED',targetEntities:[],thirdPartyDistributionChannels:[]},
        content:{media:{id:image.provider_image_urn}}}
    })
  });
  const result = await response.json().catch(()=>null);
  const ref = Object.entries(result?.headers||{}).find(([key])=>key.toLowerCase()==='x-restli-id')?.[1];
  if (!response.ok || result?.status!==201 || typeof ref!=='string' || !postUrn.test(ref))
    throw new Error('LINKEDIN_IMAGE_CREATE_RECEIPT_UNVERIFIED');
  return ref;
}
