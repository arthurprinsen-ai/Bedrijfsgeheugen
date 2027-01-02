// Measurement-only proof for a personal LinkedIn post that carries an image or document.
// The member API refuses readback (403) and the public page reader returns no attachment
// data, so the attachment can never be proven this way. Author, full copy, day and URN can.
// That is enough to measure the post and never enough for LIVE_PROVEN or provider truth.
export const PUBLIC_COPY_ONLY_CONTRACT='linkedin-personal-public-copy-only-proof-v1';
export const PUBLIC_COPY_ONLY_SCOPE='PUBLIC_COPY_ONLY_ATTACHMENT_UNVERIFIED';
export const PUBLIC_COPY_ONLY_RETRY_MS=3600000;
const URN=/^urn:li:(?:share|ugcPost):[0-9]{10,25}$/;
const text=v=>String(v??'').trim();
const amsterdamDay=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));

export function buildPublicCopyOnlyProof(readback){
  const e=readback?.ok===true?readback.evidence:null;
  if(!e||e.independent_public_readback_verified!==true||e.independent_public_full_copy_matched!==true
    ||!URN.test(text(e.public_linkedin_urn))||!Number.isFinite(Date.parse(text(e.independent_public_published_at))))return null;
  return {contract:PUBLIC_COPY_ONLY_CONTRACT,scope:PUBLIC_COPY_ONLY_SCOPE,
    public_linkedin_urn:e.public_linkedin_urn,public_post_url:e.independent_public_post_url,
    public_author_url:e.independent_public_author_url,source:e.independent_public_source,
    author_matched:true,full_copy_matched:true,attachment_verified:false,
    published_at:e.independent_public_published_at,checked_at:e.independent_public_readback_checked_at};
}

// Returns the proven publication time, or null. Every condition is re-checked by the reader.
export function publicCopyOnlyPublishedAt(row){
  if(row?.tenant_id!=='canonical'||row?.channel!=='linkedin_personal'||row?.status!=='PUBLISHED')return null;
  const ev=row.evidence||{},p=ev.public_copy_only_proof;
  if(ev.provider_create_success!==true||ev.provider_publication_ack_verified!==true)return null;
  if(p?.contract!==PUBLIC_COPY_ONLY_CONTRACT||p.scope!==PUBLIC_COPY_ONLY_SCOPE||p.attachment_verified!==false
    ||p.author_matched!==true||p.full_copy_matched!==true)return null;
  if(!URN.test(text(row.external_id))||p.public_linkedin_urn!==row.external_id)return null;
  const published=Date.parse(text(p.published_at)),checked=Date.parse(text(p.checked_at));
  if(!Number.isFinite(published)||!Number.isFinite(checked)||checked<published-300000)return null;
  if(amsterdamDay(published)!==text(row.publication_date))return null;
  return new Date(published).toISOString();
}

// One read per hour at most while the proof is missing; none once it is held for this URN.
export function publicCopyOnlyReadDue(evidence,urn,now=Date.now()){
  if(evidence?.public_copy_only_proof?.contract===PUBLIC_COPY_ONLY_CONTRACT
    &&evidence.public_copy_only_proof.public_linkedin_urn===urn)return false;
  const attempt=evidence?.public_copy_only_attempt;
  const last=attempt?.urn===urn?Date.parse(text(attempt.checked_at)):NaN;
  return !Number.isFinite(last)||now-last>=PUBLIC_COPY_ONLY_RETRY_MS;
}
