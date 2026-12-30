const origin='https://www.bedrijfsgeheugen.nl';
const destinations=new Set([origin+'/frisse-blik',origin+'/zelfscan']);
const time=v=>typeof v==='string'&&v.length?Date.parse(v):NaN;
export function companyPublicationClaim(event){
  if(event?.source!=='linkedin'||event.medium!=='social'||event.campaign!=='linkedin_company')return null;
  const key=event.publication_link_key,landing=event.publication_landing;
  if(typeof key!=='string'||!/^li-company-[0-9]{8}$/.test(key)||!destinations.has(landing))return null;
  const d=key.slice(11),date=`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}`;
  const day=time(date+'T00:00:00Z'),observed=time(event.occurred_at);
  if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==date||!Number.isFinite(observed)||observed<day)return null;
  return {key,landing,date,campaign:`powerhouse-${date}-linkedin-company`,observed};
}
export function validateCompanyPublication(event,records={}){
  const out={...event};delete out.publication_link_key;delete out.publication_landing;
  const hadPayload=event?.payload&&typeof event.payload==='object'&&!Array.isArray(event.payload);
  const payload=hadPayload?{...event.payload}:{};
  for(const field of ['publication_campaign_id','publication_external_id','publication_channel'])delete payload[field];
  if(hadPayload)out.payload=payload;
  const c=companyPublicationClaim(event);if(!c)return out;
  const {links=[],proofs=[],posts=[]}=records;
  if(links.length!==1||proofs.length!==1||posts.length!==1)return out;
  const [l]=links,[p]=proofs,[s]=posts;
  if(l.key!==c.key||l.campaign_key!==c.campaign||l.destination!==c.landing||l.status!=='active'||
     !(time(l.created_at)<=c.observed)||!(time(l.updated_at)<=c.observed)||
     (l.expires_at!==null&&!(time(l.expires_at)>c.observed)))return out;
  if(p.tenant_id!=='canonical'||p.channel!=='linkedin_company'||p.publication_date!==c.date||p.status!=='LIVE_PROVEN'||
     !/^urn:li:(?:share|ugcPost):[0-9]+$/.test(p.external_id)||!(time(p.published_at)<=c.observed)||!Number.isFinite(time(p.live_proven_at)))return out;
  if(s.tenant_id!=='bedrijfsgeheugen'||s.platform!=='linkedin'||s.channel_kind!=='linkedin_company'||s.source_campaign_id!==c.campaign||s.external_post_id!==p.external_id||!(time(s.published_at)<=c.observed))return out;
  // This validates the claimed campaign against the existing publication ledger.
  // It is not proof of a native click, qualified customer, or paid order.
  out.payload={...payload,publication_campaign_id:c.campaign,publication_external_id:p.external_id,publication_channel:'linkedin_company'};
  return out;
}

export async function resolveCompanyPublication(client,event){
  const claim=companyPublicationClaim(event);
  if(!claim)return {ok:true,event:validateCompanyPublication(event)};
  try{
    const [links,proofs,posts]=await Promise.all([
      client.from('bg_campaign_links').select('key,campaign_key,destination,status,created_at,updated_at,expires_at').eq('key',claim.key).limit(2),
      client.from('content_publication_obligations').select('tenant_id,channel,publication_date,status,external_id,published_at,live_proven_at').eq('tenant_id','canonical').eq('channel','linkedin_company').eq('publication_date',claim.date).limit(2),
      client.from('social_posts').select('tenant_id,platform,channel_kind,external_post_id,source_campaign_id,published_at').eq('tenant_id','bedrijfsgeheugen').eq('platform','linkedin').eq('channel_kind','linkedin_company').eq('source_campaign_id',claim.campaign).limit(2),
    ]);
    if(links.error||proofs.error||posts.error)return {ok:false};
    return {ok:true,event:validateCompanyPublication(event,{links:links.data||[],proofs:proofs.data||[],posts:posts.data||[]})};
  }catch{return {ok:false};}
}
