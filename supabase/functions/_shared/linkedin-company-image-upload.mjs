import {readVerifiedLinkedInImageBytes} from './linkedin-image-independent-review.mjs';

const company = 'linkedin_company';
const author = 'urn:li:organization:18234216';
const imageUrn = /^urn:li:image:[A-Za-z0-9_-]+$/;
const sha256 = /^[a-f0-9]{64}$/;
const base = 'https://api.linkedin.com/rest/images';
const proxyUrl = 'https://backend.composio.dev/api/v3.1/tools/execute/proxy';

export function companyImageIntent({source, runDate}) {
  const asset = source?.evidence?.linkedin_company_image;
  if (source?.target_channel!==company || source.run_date!==runDate || !['suggested','accepted'].includes(source.status)
    || typeof source.recommendation_id!=='string' || !source.recommendation_id
    || !asset || asset.contract!=='LINKEDIN-APPROVED-SOURCE-IMAGE-v1'
    || asset.editorial_approved!==true || asset.content_rights_verified!==true
    || !['image/png','image/jpeg'].includes(asset.mime_type) || typeof asset.sha256!=='string'
    || !sha256.test(asset.sha256)) return null;
  return {source_id:source.recommendation_id,run_date:runDate,media_sha256:asset.sha256,mime_type:asset.mime_type};
}

async function linkedinProxy({apiKey,accountId,userId,endpoint,method,body,binaryBody,fetchProxy}) {
  if (!apiKey || !accountId || !userId) throw new Error('LINKEDIN_IMAGE_AUTH_BINDING_REQUIRED');
  const response=await fetchProxy(proxyUrl,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'content-type':'application/json','x-api-key':apiKey},
    body:JSON.stringify({connected_account_id:accountId,user_id:userId,endpoint,method,
      parameters:[
        {name:'Linkedin-Version',type:'header',value:'202611'},
        {name:'X-Restli-Protocol-Version',type:'header',value:'2.0.0'},
      ],
      ...(body?{body}:{}),...(binaryBody?{binary_body:binaryBody}:{})
    }),
  });
  if (!response.ok) throw new Error('LINKEDIN_IMAGE_PROXY_HTTP_' + response.status);
  return response.json();
}

function uploadEndpoint(value, urn) {
  if (typeof value!=='string') return null;
  const url=URL.parse(value);
  const path='/dms-uploads/'+urn.slice('urn:li:image:'.length)+'/uploaded-image/0';
  return url?.origin==='https://www.linkedin.com' && !url.username && !url.password
    && !url.hash && url.pathname===path ? url.href : null;
}

export async function prepareCompanyImage({ctx,intent,checkpoint,storageBase,saveCheckpoint,fetchProxy=fetch,fetchFile=fetch}) {
  if (ctx?.targetOrg!==author || ctx.companyReadbackReady!==true)
    throw new Error('LINKEDIN_IMAGE_COMPANY_READBACK_REQUIRED');
  if (!sha256.test(intent?.text_sha256) || !sha256.test(intent?.media_sha256))
    throw new Error('LINKEDIN_IMAGE_PREPARATION_BINDING_REQUIRED');
  if (checkpoint && Object.keys(intent).some(key=>intent[key]!==checkpoint.intent?.[key]))
    throw new Error('LINKEDIN_IMAGE_PREPARATION_BINDING_CHANGED');
  const proxy = (endpoint,method,body,binaryBody) => linkedinProxy({
    apiKey:ctx.apiKey,accountId:ctx.accountId,userId:ctx.userId,endpoint,method,body,binaryBody,fetchProxy
  });
  let urn=checkpoint?.image_urn;
  const attempt=checkpoint?.attempt||1;
  if (!checkpoint || checkpoint.phase==='READY_TO_REGISTER') {
    const bytes=await readVerifiedLinkedInImageBytes({
      storageBase,mime:intent.mime_type,sha:intent.media_sha256,maxBytes:4_000_000,fetchFile
    });
    if (!bytes) throw new Error('LINKEDIN_IMAGE_SOURCE_BYTES_MISMATCH');
    if (!await saveCheckpoint({intent,phase:'REGISTERING',attempt})) return null;
    let init;
    try {
      init=await proxy(base+'?action=initializeUpload','POST',{initializeUploadRequest:{owner:author}});
    } catch (error) {
      if (['LINKEDIN_IMAGE_PROXY_HTTP_401','LINKEDIN_IMAGE_PROXY_HTTP_403'].includes(error?.message))
        await saveCheckpoint({intent,phase:'READY_TO_REGISTER',attempt});
      throw error;
    }
    if ([401,403].includes(init?.status)) {
      await saveCheckpoint({intent,phase:'READY_TO_REGISTER',attempt});
      throw new Error('LINKEDIN_IMAGE_REGISTRATION_AUTH_REQUIRED');
    }
    urn=init?.data?.value?.image;
    if (init?.status!==200 || typeof urn!=='string' || !imageUrn.test(urn)) throw new Error('LINKEDIN_IMAGE_REGISTER_UNVERIFIED');
    const endpoint=uploadEndpoint(init.data.value.uploadUrl,urn);
    if (!endpoint || !Number.isFinite(init.data.value.uploadUrlExpiresAt) || init.data.value.uploadUrlExpiresAt<=Date.now())
      throw new Error('LINKEDIN_IMAGE_UPLOAD_ENDPOINT_UNVERIFIED');
    if (!await saveCheckpoint({intent,phase:'REGISTERED',image_urn:urn,attempt,upload_expires_at:init.data.value.uploadUrlExpiresAt})) return null;
    let binary='';
    for (let offset=0;offset<bytes.length;offset+=8192) binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
    const uploaded=await proxy(endpoint,'PUT',null,{base64:btoa(binary),content_type:intent.mime_type});
    if (![200,201,204].includes(uploaded?.status)) throw new Error('LINKEDIN_IMAGE_UPLOAD_UNVERIFIED');
  }
  if (typeof urn!=='string' || !imageUrn.test(urn)) throw new Error('LINKEDIN_IMAGE_REGISTRATION_RECONCILIATION_REQUIRED');
  const ready=await proxy(base+'/'+encodeURIComponent(urn),'GET');
  if (ready?.status!==200 || ready.data?.id!==urn || ready.data?.owner!==author) throw new Error('LINKEDIN_IMAGE_READBACK_MISMATCH');
  if (ready.data.status==='WAITING_UPLOAD' && checkpoint?.phase==='REGISTERED'
    && checkpoint.upload_expires_at<=Date.now() && attempt===1)
    await saveCheckpoint({intent,phase:'READY_TO_REGISTER',attempt:2});
  if (ready.data.status!=='AVAILABLE') return null;
  return {contract:'LINKEDIN-VERIFIED-IMAGE-UPLOAD-v1',owner:'powerhouse-social-publisher',status:'AVAILABLE',
    run_date:intent.run_date,channel:company,provider_image_urn:urn,author_urn:author,uploaded_media_sha256:intent.media_sha256};
}
