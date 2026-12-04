// Canonical publication obligations remain the source of truth for LIVE_PROVEN
// organization-post identity. This bridge ONLY registers posts for measurement.
const URN=/^urn:li:(?:share|ugcPost):[0-9]{10,25}$/;
export const BRAND_SOCIAL_TENANT='bedrijfsgeheugen';

export function verifiedCompanyPost(row,now=new Date()){
  if(!row||row.tenant_id!=='canonical'||row.channel!=='linkedin_company'||row.status!=='LIVE_PROVEN')return null;
  const urn=String(row.external_id||'');
  const observed=Date.parse(row.live_proven_at||'');
  const published=Date.parse(row.published_at||'');
  if(!URN.test(urn)||!Number.isFinite(observed)||!Number.isFinite(published))return null;
  const current=now instanceof Date?now.getTime():Date.parse(now);
  if(!Number.isFinite(current)||observed>current+300000||published>current+300000)return null;
  if(current-published>35*86400000||published>observed+300000)return null;
  const day=String(row.publication_date||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return null;
  return {
    tenant_id:BRAND_SOCIAL_TENANT,
    post_id:'linkedin-company:'+urn,
    platform:'linkedin',external_post_id:urn,
    published_at:new Date(published).toISOString(),
    channel_name:'Bedrijfsgeheugen LinkedIn company',
    channel_kind:'linkedin_company',
    source_campaign_id:'publication:'+day+':linkedin_company',
    learning_status:'pending_measurement'
  };
}
export function verifiedCompanyPostBatch(rows=[],now=new Date(),max=30){
  if(!Array.isArray(rows))throw new TypeError('PUBLICATION_PROOF_ROWS_REQUIRED');
  const cap=Math.max(1,Math.min(30,Math.floor(Number(max)||30)));
  const unique=new Map();
  for(const row of rows){
    const post=verifiedCompanyPost(row,now);
    if(post&&!unique.has(post.external_post_id))unique.set(post.external_post_id,post);
  }
  return [...unique.values()].sort((a,b)=>a.published_at.localeCompare(b.published_at)).slice(-cap);
}

const companyAuthor='urn:li:organization:18234216';

export function companyCampaignCandidate(proof,now=new Date()){
  const post=verifiedCompanyPost(proof,now);
  const e=proof?.evidence;
  const readback=e?.linkedin_readback;
  if(!post||e?.provider_truth_verified!==true||e.provider_post_id!==post.external_post_id
    ||e.measurable_link_verified!==true||e.author_urn!==companyAuthor
    ||readback?.id!==post.external_post_id||readback.author!==companyAuthor
    ||readback.lifecycleState?.toUpperCase?.()!=='PUBLISHED')return null;
  const day=proof.publication_date;
  const key='li-company-'+day.replaceAll('-','');
  const campaign='powerhouse-'+day+'-linkedin-company';
  const publicUrl='https://www.bedrijfsgeheugen.nl/g/'+key;
  if(e.campaign_key!==campaign||e.measurable_link!==publicUrl||typeof readback.commentary!=='string')return null;
  const links=[...readback.commentary.matchAll(/https?:\/\/[^\s<>()]+/gu)]
    .map(match=>match[0].replace(/[.,!?;:]+$/,''));
  if(links.length!==1)return null;
  const link=links[0];
  if(link!==publicUrl&&!/^https:\/\/lnkd\.in\/[A-Za-z0-9_-]+$/.test(link))return null;
  return {externalId:post.external_post_id,campaign,key,publicUrl,link,placeholder:post.source_campaign_id};
}

export async function confirmedCompanyCampaign(candidate,registry,fetchRedirect=fetch){
  if(!candidate||registry?.key!==candidate.key||registry.campaign_key!==candidate.campaign
    ||registry.status!=='active'||(registry.expires_at&&!(Date.parse(registry.expires_at)>Date.now())))return false;
  if(candidate.link===candidate.publicUrl)return true;
  if(!/^https:\/\/lnkd\.in\/[A-Za-z0-9_-]+$/.test(candidate.link))return false;
  try{
    const r=await fetchRedirect(candidate.link,{redirect:'manual',signal:AbortSignal.timeout(6000)});
    if(r.status===200&&r.headers.get('content-type')?.split(';')[0].trim().toLowerCase()==='text/html'){
      const html=await r.text();
      if(html.length>32_768||!/<title>\s*LinkedIn\s*<\/title>/i.test(html))return false;
      // LinkedIn shows this destination on its external-link warning. Read
      // the single intentional outbound anchor and never navigate through it.
      const links=[...html.matchAll(/<a\b[^>]*>/gi)].map(match=>match[0]).filter(anchor=>
        /\sdata-tracking-control-name="external_url_click"(?:\s|>)/i.test(anchor)
        &&/\sdata-tracking-will-navigate(?:\s|>)/i.test(anchor));
      const destinations=links.length===1?[...links[0].matchAll(/\shref="([^"]*)"/gi)]:[];
      return destinations.length===1&&destinations[0][1]===candidate.publicUrl;
    }
    const target=URL.parse(r.headers.get('location')||'',candidate.link);
    const expected=new URL(candidate.publicUrl);
    return [301,302,303,307,308].includes(r.status)&&target?.origin===expected.origin
      &&target.pathname===expected.pathname&&!target.username&&!target.password;
  }catch{return false;}
}
