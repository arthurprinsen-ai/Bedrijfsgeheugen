import {readLinkedInPostAttachments} from './linkedin-post-attachment-readback.mjs';
import {renderApprovedLinkedInDocument, LINKEDIN_DOCUMENT_TEMPLATE_VERSION,
  LINKEDIN_DOCUMENT_MAX_BYTES, LINKEDIN_DOCUMENT_MIN_PAGES, LINKEDIN_DOCUMENT_MAX_PAGES} from './linkedin-document-render.mjs';

// Own PDF-only bucket; `media` holds site images and video and refuses application/pdf.
export const LINKEDIN_DOCUMENT_BUCKET = 'linkedin-documents';
export const LINKEDIN_DOCUMENT_TRANSPORT = 'linkedin-composio-document-v1';
const documentUrn = /^urn:li:document:[A-Za-z0-9_-]+$/;
const postUrn = /^urn:li:(?:share|ugcPost):[A-Za-z0-9_-]+$/;
const digestPattern = /^[a-f0-9]{64}$/;
const base = 'https://api.linkedin.com/rest/documents';
const proxyUrl = 'https://backend.composio.dev/api/v3.1/tools/execute/proxy';
const channels = {
  linkedin_personal:{id:'6a70381699afb44349f0fb35', author:/^urn:li:person:[A-Za-z0-9_-]+$/},
  linkedin_company:{id:'6a70381699afb44349f0fb36', author:/^urn:li:organization:18234216$/}
};
const manifestKeys = ['contract','run_date','channel','channel_id','final_text_hash','final_media_sha256',
  'mime_type','provider_document_urn','author_urn','title','page_count','template_version','source_id','source_revision'];
const intentKeys = ['contract','run_date','channel','source_id','source_revision','final_text_hash',
  'template_version','editorial_format','text_sha256','media_sha256','mime_type','author_urn'];
const actorKeys = ['account_id','user_id','author_urn'];
const present = value => typeof value === 'string' && value.trim().length > 0;
const same = (left, right, keys) => !!left && !!right && keys.every(key => left[key] === right[key]);
function validDay(day) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day || '') && Number.isFinite(Date.parse(day + 'T00:00:00Z'))
    && new Date(day + 'T00:00:00Z').toISOString().slice(0,10) === day;
}
async function sha256(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
    .map(byte => byte.toString(16).padStart(2,'0')).join('');
}
function validPdfBytes(bytes) {
  return bytes instanceof Uint8Array && bytes.length >= 128 && bytes.length <= LINKEDIN_DOCUMENT_MAX_BYTES
    && new TextDecoder().decode(bytes.subarray(0,8)) === '%PDF-1.7'
    && /%%EOF\s*$/.test(new TextDecoder().decode(bytes.subarray(-32)));
}
function validManifest(manifest) {
  return !!manifest && Object.hasOwn(channels,manifest.channel)
    && manifest.contract === 'LINKEDIN-DOCUMENT-MANIFEST-v1' && validDay(manifest.run_date)
    && manifest.channel_id === channels[manifest.channel].id && channels[manifest.channel].author.test(manifest.author_urn)
    && digestPattern.test(manifest.final_text_hash) && digestPattern.test(manifest.final_media_sha256)
    && digestPattern.test(manifest.source_revision) && present(manifest.source_id)
    && manifest.mime_type === 'application/pdf' && documentUrn.test(manifest.provider_document_urn)
    && present(manifest.title) && Array.from(manifest.title).length <= 200
    && !/[\u0000-\u001f\u007f]/u.test(manifest.title)
    && Number.isInteger(manifest.page_count) && manifest.page_count >= LINKEDIN_DOCUMENT_MIN_PAGES
    && manifest.page_count <= LINKEDIN_DOCUMENT_MAX_PAGES
    && manifest.template_version === LINKEDIN_DOCUMENT_TEMPLATE_VERSION;
}
function validIntent(intent) {
  return !!intent && intent.contract === 'LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1'
    && Object.hasOwn(channels,intent.channel) && validDay(intent.run_date)
    && present(intent.source_id) && digestPattern.test(intent.source_revision)
    && digestPattern.test(intent.final_text_hash)
    && intent.template_version === LINKEDIN_DOCUMENT_TEMPLATE_VERSION && intent.editorial_format === 'carrousel';
}
function denied(reason) {
  return {contract:'LINKEDIN-INDEPENDENT-DOCUMENT-REVIEW-v1',approved:false,
    exact_file_bytes_verified:false,rendered_from_approved_copy:false,reason};
}

// Immutable, content-addressed upload. An existing file is fine only when its bytes are identical.
export async function storeLinkedInDocument({storage,storageBase,sha,bytes,fetchFile=fetch} = {}) {
  const {error} = await storage.from(LINKEDIN_DOCUMENT_BUCKET).upload(sha + '.pdf',bytes,
    {contentType:'application/pdf',upsert:false,cacheControl:'31536000'});
  const stored = await readVerifiedLinkedInDocumentBytes({storageBase,sha,fetchFile});
  if (!stored || stored.length !== bytes.length || !stored.every((byte,index) => byte === bytes[index]))
    throw new Error('LINKEDIN_DOCUMENT_ASSET_STORE_FAILED'
      + (error ? ':' + String(error.message || error.error || 'UPLOAD_REFUSED').slice(0,160) : ''));
}
export async function readVerifiedLinkedInDocumentBytes({storageBase,sha,fetchFile=fetch} = {}) {
  if (!digestPattern.test(sha) || !present(storageBase)) return null;
  let url;
  try { url = new URL('/storage/v1/object/public/' + LINKEDIN_DOCUMENT_BUCKET + '/' + sha + '.pdf',storageBase); }
  catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const response = await fetchFile(url,{redirect:'error',signal:AbortSignal.timeout(10000)});
  if (response.status === 429 || response.status >= 500)
    throw new Error('LINKEDIN_DOCUMENT_STORAGE_TEMPORARILY_UNAVAILABLE');
  if (!response.ok || !response.body
    || response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/pdf') return null;
  const reader = response.body.getReader(), buffer = new Uint8Array(LINKEDIN_DOCUMENT_MAX_BYTES);
  let length = 0;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array) || length + value.length > buffer.length) return null;
      buffer.set(value,length); length += value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const bytes = buffer.subarray(0,length);
  return validPdfBytes(bytes) && await sha256(bytes) === sha ? bytes : null;
}

export async function reviewLinkedInDocumentBytes({manifest,uploadReceipt,body,intent,runDate,
  channel,channelId,storageBase,pdfLib,fetchFile=fetch} = {}) {
  if (!validManifest(manifest) || !validIntent(intent) || !Object.hasOwn(channels,channel)
    || manifest.channel !== channel || manifest.channel_id !== channelId || channelId !== channels[channel].id
    || manifest.run_date !== runDate || intent.run_date !== runDate || intent.channel !== channel
    || !same(manifest,intent,['source_id','source_revision','final_text_hash','template_version']))
    return denied('DOCUMENT_SOURCE_OR_MANIFEST_BINDING_REQUIRED');
  if (uploadReceipt?.contract !== 'LINKEDIN-VERIFIED-DOCUMENT-UPLOAD-v1'
    || uploadReceipt.owner !== 'powerhouse-social-publisher' || uploadReceipt.status !== 'AVAILABLE'
    || !same(uploadReceipt,manifest,['run_date','channel','provider_document_urn','author_urn'])
    || uploadReceipt.uploaded_media_sha256 !== manifest.final_media_sha256)
    return denied('DOCUMENT_UPLOAD_RECEIPT_MISMATCH');
  try {
    if (typeof body !== 'string' || await sha256(new TextEncoder().encode(body.trim())) !== manifest.final_text_hash)
      return denied('DOCUMENT_APPROVED_TEXT_HASH_MISMATCH');
    const bytes = await readVerifiedLinkedInDocumentBytes({storageBase,sha:manifest.final_media_sha256,fetchFile});
    if (!bytes) return denied('DOCUMENT_STORED_BYTES_MISMATCH');
    const expected = await renderApprovedLinkedInDocument({body,runDate,channel,pdfLib});
    if (!same(expected,manifest,['final_text_hash','final_media_sha256','page_count','template_version','title'])
      || expected.bytes.length !== bytes.length || !expected.bytes.every((byte,index) => byte === bytes[index]))
      return denied('DOCUMENT_INDEPENDENT_RENDER_MISMATCH');
    const parsed = await pdfLib.PDFDocument.load(bytes,{updateMetadata:false,ignoreEncryption:false});
    if (parsed.isEncrypted || parsed.getPageCount() !== manifest.page_count)
      return denied('DOCUMENT_PAGE_STRUCTURE_MISMATCH');
    return {contract:'LINKEDIN-INDEPENDENT-DOCUMENT-REVIEW-v1',approved:true,
      exact_file_bytes_verified:true,rendered_from_approved_copy:true,approved_manifest:{...manifest}};
  } catch {
    return denied('DOCUMENT_INDEPENDENT_REVIEW_UNAVAILABLE');
  }
}

export function approvedLinkedInDocument(receipt,manifest,textHash) {
  const approved = receipt?.approved_manifest;
  if (receipt?.contract !== 'LINKEDIN-INDEPENDENT-DOCUMENT-REVIEW-v1' || receipt.approved !== true
    || receipt.exact_file_bytes_verified !== true || receipt.rendered_from_approved_copy !== true
    || !validManifest(approved) || !validManifest(manifest) || !digestPattern.test(textHash)
    || approved.final_text_hash !== textHash || !same(approved,manifest,manifestKeys)) return null;
  return approved;
}

export function linkedInDocumentReadbackMatches(post,expectedDocumentUrn) {
  if (expectedDocumentUrn === '') return true;
  if (!documentUrn.test(expectedDocumentUrn)) return false;
  const attachment = readLinkedInPostAttachments(post);
  return attachment.format === 'DOCUMENT' && attachment.asset_urns.length === 1
    && attachment.asset_urns[0] === expectedDocumentUrn;
}

async function linkedinProxy({apiKey,accountId,userId,endpoint,method,body,binaryBody,fetchProxy}) {
  if (![apiKey,accountId,userId].every(present)) throw new Error('LINKEDIN_DOCUMENT_AUTH_BINDING_REQUIRED');
  const response = await fetchProxy(proxyUrl,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(binaryBody ? 30000 : 15000),
    headers:{'content-type':'application/json','x-api-key':apiKey},
    body:JSON.stringify({connected_account_id:accountId,user_id:userId,endpoint,method,
      parameters:[{name:'Linkedin-Version',type:'header',value:'202611'},
        {name:'X-Restli-Protocol-Version',type:'header',value:'2.0.0'},
        {name:'Content-Type',type:'header',value:binaryBody ? 'application/pdf' : 'application/json'}],
      ...(body ? {body} : {}),...(binaryBody ? {binary_body:binaryBody} : {})})
  });
  if (!response.ok) throw new Error('LINKEDIN_DOCUMENT_PROXY_HTTP_' + response.status);
  return response.json();
}
function verifiedUploadEndpoint(value,urn) {
  if (typeof value !== 'string') return null;
  let url; try { url = new URL(value); } catch { return null; }
  // Documented form: an opaque ID that is not necessarily the URN suffix. Live form (observed
  // 29 December 2026): /sp/v2/<document ID>/ads-uploadedDocument/<opaque>/0, bound to this exact URN.
  const live = '/dms-uploads/sp/v2/' + urn.slice('urn:li:document:'.length) + '/ads-uploadedDocument/';
  const liveForm = url.pathname.startsWith(live) && /^[A-Za-z0-9_-]+\/0$/.test(url.pathname.slice(live.length));
  return url.origin === 'https://www.linkedin.com' && !url.username && !url.password && !url.hash
    && (liveForm || /^\/dms-uploads\/[A-Za-z0-9_-]+\/ads-uploadedDocument\/0$/.test(url.pathname)) ? url.href : null;
}

export async function prepareLinkedInDocument({ctx,intent,bytes,checkpoint,saveCheckpoint,fetchProxy=fetch} = {}) {
  if (!validIntent(intent) || !digestPattern.test(intent.text_sha256) || intent.text_sha256 !== intent.final_text_hash
    || !digestPattern.test(intent.media_sha256) || intent.mime_type !== 'application/pdf'
    || !channels[intent.channel].author.test(intent.author_urn) || ctx?.authorUrn !== intent.author_urn
    || ![ctx?.apiKey,ctx?.accountId,ctx?.userId].every(present) || typeof saveCheckpoint !== 'function')
    throw new Error('LINKEDIN_DOCUMENT_PREPARATION_BINDING_REQUIRED');
  if (!validPdfBytes(bytes) || await sha256(bytes) !== intent.media_sha256)
    throw new Error('LINKEDIN_DOCUMENT_SOURCE_BYTES_MISMATCH');
  const actor = {account_id:ctx.accountId,user_id:ctx.userId,author_urn:ctx.authorUrn};
  if (checkpoint && (!same(checkpoint.intent,intent,intentKeys) || !same(checkpoint.actor,actor,actorKeys)))
    throw new Error('LINKEDIN_DOCUMENT_PREPARATION_BINDING_CHANGED');
  if (checkpoint && !['READY_TO_REGISTER','REGISTERING','REGISTERED','UPLOADED','AVAILABLE'].includes(checkpoint.phase))
    throw new Error('LINKEDIN_DOCUMENT_CHECKPOINT_INVALID');
  const attempt = checkpoint?.attempt ?? 1;
  if (!Number.isInteger(attempt) || attempt < 1 || attempt > 2)
    throw new Error('LINKEDIN_DOCUMENT_CHECKPOINT_INVALID');
  if (checkpoint?.phase === 'READY_TO_REGISTER' && attempt === 2
    && (!documentUrn.test(checkpoint.supersedes_document_urn)
      || checkpoint.recovery_evidence?.document_urn !== checkpoint.supersedes_document_urn
      || checkpoint.recovery_evidence?.author_urn !== ctx.authorUrn
      || checkpoint.recovery_evidence?.status !== 'WAITING_UPLOAD'
      || (checkpoint.recovery_evidence?.upload_endpoint_rejected !== true
        && (!Number.isFinite(checkpoint.recovery_evidence?.expired_upload_at)
          || checkpoint.recovery_evidence.expired_upload_at > Date.now()))))
    throw new Error('LINKEDIN_DOCUMENT_RECOVERY_PROOF_REQUIRED');
  const recovery = attempt === 2 && documentUrn.test(checkpoint?.supersedes_document_urn)
    ? {supersedes_document_urn:checkpoint.supersedes_document_urn,recovery_evidence:{...checkpoint.recovery_evidence}} : {};
  const save = extra => saveCheckpoint({intent:{...intent},actor:{...actor},attempt,...recovery,...extra});
  const proxy = (endpoint,method,body,binaryBody) => linkedinProxy({apiKey:ctx.apiKey,
    accountId:ctx.accountId,userId:ctx.userId,endpoint,method,body,binaryBody,fetchProxy});
  let urn = checkpoint?.document_urn;
  if (!checkpoint || checkpoint.phase === 'READY_TO_REGISTER') {
    if (await save({phase:'REGISTERING'}) !== true) return null;
    let initialized;
    try { initialized = await proxy(base + '?action=initializeUpload','POST',{
      initializeUploadRequest:{owner:ctx.authorUrn}
    }); } catch (error) {
      if (['LINKEDIN_DOCUMENT_PROXY_HTTP_401','LINKEDIN_DOCUMENT_PROXY_HTTP_403'].includes(error?.message))
        await save({phase:'READY_TO_REGISTER'});
      throw error;
    }
    if ([401,403].includes(initialized?.status)) {
      await save({phase:'READY_TO_REGISTER'});
      throw new Error('LINKEDIN_DOCUMENT_REGISTRATION_AUTH_REQUIRED');
    }
    urn = initialized?.data?.value?.document;
    if (initialized?.status !== 200 || !documentUrn.test(urn))
      throw new Error('LINKEDIN_DOCUMENT_REGISTER_UNVERIFIED');
    const endpoint = verifiedUploadEndpoint(initialized.data.value.uploadUrl,urn);
    const expires = initialized.data.value.uploadUrlExpiresAt;
    if (!endpoint || !Number.isFinite(expires) || expires <= Date.now()) {
      // Preserve the known registration even if the returned upload endpoint is rejected.
      // Nothing was uploaded: the flag allows one new registration after a corrected rule.
      await save({phase:'REGISTERED',document_urn:urn,upload_endpoint_rejected:true});
      throw new Error('LINKEDIN_DOCUMENT_UPLOAD_ENDPOINT_UNVERIFIED');
    }
    // Persist BEFORE the binary side effect. A subsequent turn only reads this
    // exact document; timeout/unknown acknowledgement never repeats PUT/create.
    if (await save({phase:'REGISTERED',document_urn:urn,upload_expires_at:expires}) !== true) return null;
    let binary = '';
    for (let offset=0;offset<bytes.length;offset+=8192)
      binary += String.fromCharCode(...bytes.subarray(offset,offset+8192));
    const uploaded = await proxy(endpoint,'PUT',null,{base64:btoa(binary),content_type:'application/pdf'});
    if (![200,201,204].includes(uploaded?.status)) throw new Error('LINKEDIN_DOCUMENT_UPLOAD_UNVERIFIED');
    if (await save({phase:'UPLOADED',document_urn:urn,upload_expires_at:expires}) !== true) return null;
  }
  if (!documentUrn.test(urn) || checkpoint?.phase === 'REGISTERING')
    throw new Error('LINKEDIN_DOCUMENT_REGISTRATION_RECONCILIATION_REQUIRED');
  const ready = await proxy(base + '/' + encodeURIComponent(urn),'GET');
  if (ready?.status !== 200 || ready.data?.id !== urn || ready.data?.owner !== ctx.authorUrn)
    throw new Error('LINKEDIN_DOCUMENT_READBACK_MISMATCH');
  if (ready.data.status === 'PROCESSING_FAILED') throw new Error('LINKEDIN_DOCUMENT_PROCESSING_FAILED');
  const endpointRejected = checkpoint?.upload_endpoint_rejected === true;
  if (ready.data.status === 'WAITING_UPLOAD' && checkpoint?.phase === 'REGISTERED' && attempt === 1
    && (endpointRejected || (Number.isFinite(checkpoint.upload_expires_at) && checkpoint.upload_expires_at <= Date.now()))) {
    // One bounded recovery, only after an exact owner/URN GET proves that the
    // original upload never became available, and the signed upload URL expired or was never used.
    // The existing source owner resumes attempt two; this call never repeats PUT.
    await save({phase:'READY_TO_REGISTER',attempt:2,supersedes_document_urn:urn,
      recovery_evidence:{status:'WAITING_UPLOAD',document_urn:urn,author_urn:ctx.authorUrn,
        ...(endpointRejected ? {upload_endpoint_rejected:true} : {expired_upload_at:checkpoint.upload_expires_at})}});
    return null;
  }
  if (['WAITING_UPLOAD','PROCESSING'].includes(ready.data.status)) return null;
  if (ready.data.status !== 'AVAILABLE') throw new Error('LINKEDIN_DOCUMENT_STATUS_UNVERIFIED');
  if (await save({phase:'AVAILABLE',document_urn:urn}) !== true) return null;
  return {contract:'LINKEDIN-VERIFIED-DOCUMENT-UPLOAD-v1',owner:'powerhouse-social-publisher',status:'AVAILABLE',
    run_date:intent.run_date,channel:intent.channel,provider_document_urn:urn,
    author_urn:ctx.authorUrn,uploaded_media_sha256:intent.media_sha256};
}

export async function publishPreparedLinkedInDocument({apiKey,accountId,userId,author,commentary,document,fetchProxy=fetch} = {}) {
  const copy = typeof commentary === 'string' ? commentary.trim() : '';
  if (![apiKey,accountId,userId].every(present) || !copy || !validManifest(document)
    || document.author_urn !== author || await sha256(new TextEncoder().encode(copy)) !== document.final_text_hash)
    throw new Error('LINKEDIN_DOCUMENT_TRANSPORT_BINDING_REQUIRED');
  // The original publisher owns dispatch idempotency and records uncertainty.
  // This helper performs exactly one create request and never retries it.
  const result = await linkedinProxy({apiKey,accountId,userId,endpoint:'https://api.linkedin.com/rest/posts',
    method:'POST',fetchProxy,body:{author,commentary:copy,visibility:'PUBLIC',lifecycleState:'PUBLISHED',
      distribution:{feedDistribution:'MAIN_FEED',targetEntities:[],thirdPartyDistributionChannels:[]},
      content:{media:{id:document.provider_document_urn,title:document.title}}}});
  const ref = Object.entries(result?.headers || {}).find(([key]) => key.toLowerCase() === 'x-restli-id')?.[1];
  if (result?.status !== 201 || typeof ref !== 'string' || !postUrn.test(ref))
    throw new Error('LINKEDIN_DOCUMENT_CREATE_RECEIPT_UNVERIFIED');
  return ref;
}
