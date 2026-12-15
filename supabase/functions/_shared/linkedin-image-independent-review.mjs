const channels = {
  linkedin_personal: {id:'6a70381699afb44349f0fb35', author:/^urn:li:person:[A-Za-z0-9_-]+$/},
  linkedin_company: {id:'6a70381699afb44349f0fb36', author:/^urn:li:organization:18234216$/}
};
const digestPattern = /^[0-9a-f]{64}$/;
const mimeExtensions = {'image/jpeg':'jpg','image/png':'png'};
const MAX_BYTES = 8 * 1024 * 1024;

export async function reviewLinkedInImageBytes({channel,runDate,textHash,manifest,uploadReceipt,storageBase,fetchFile = fetch}) {
  if (!Object.hasOwn(channels,channel) || !manifest || !uploadReceipt) return null;
  const {id,author} = channels[channel];
  if (!Object.hasOwn(mimeExtensions,manifest.mime_type)
    || manifest.contract !== 'LINKEDIN-SINGLE-IMAGE-MANIFEST-v1'
    || manifest.run_date !== runDate || manifest.channel !== channel || manifest.channel_id !== id
    || manifest.final_text_hash !== textHash || !digestPattern.test(textHash)
    || !digestPattern.test(manifest.final_media_sha256)
    || !/^urn:li:image:[A-Za-z0-9_-]+$/.test(manifest.provider_image_urn)
    || uploadReceipt.contract !== 'LINKEDIN-VERIFIED-IMAGE-UPLOAD-v1'
    || uploadReceipt.owner !== 'powerhouse-social-publisher' || uploadReceipt.status !== 'AVAILABLE'
    || uploadReceipt.run_date !== runDate || uploadReceipt.channel !== channel
    || uploadReceipt.provider_image_urn !== manifest.provider_image_urn
    || uploadReceipt.uploaded_media_sha256 !== manifest.final_media_sha256
    || !author.test(uploadReceipt.author_urn)
    || manifest.author_urn !== uploadReceipt.author_urn) return null;

  const bytes = await readVerifiedLinkedInImageBytes({storageBase, mime:manifest.mime_type, sha:manifest.final_media_sha256, fetchFile});
  if (!bytes) return null;
  return {contract:'LINKEDIN-INDEPENDENT-IMAGE-REVIEW-v1',approved:true,exact_file_bytes_verified:true,approved_manifest:manifest};
}

export async function readVerifiedLinkedInImageBytes({storageBase, mime, sha, maxBytes = MAX_BYTES, fetchFile = fetch}) {
  if (!Object.hasOwn(mimeExtensions,mime) || typeof sha!=='string' || !digestPattern.test(sha)) return null;
  const url = new URL('/storage/v1/object/public/media/linkedin-reviewed/' + sha + '.' + mimeExtensions[mime],storageBase);
  if (url.protocol !== 'https:') return null;
  const response = await fetchFile(url,{redirect:'error',signal:AbortSignal.timeout(7000)});
  if (!response.ok || !response.body || response.headers.get('content-type')?.split(';')[0] !== mime) return null;
  const bytes = new Uint8Array(maxBytes);
  const reader = response.body.getReader();
  let length = 0;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      if (length + value.length > maxBytes) return null;
      bytes.set(value,length);
      length += value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const header = mime === 'image/png' ? [137,80,78,71,13,10,26,10] : [255,216,255];
  if (length <= header.length || !header.every((byte,i) => bytes[i] === byte)) return null;
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.subarray(0,length)))]
    .map(byte => byte.toString(16).padStart(2,'0')).join('');
  return hash===sha ? bytes.subarray(0,length) : null;
}
