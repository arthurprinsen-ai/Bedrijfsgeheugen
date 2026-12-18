// Pure, deterministic. Turns allowed Tavily signals plus DataForSEO demand into a
// channel advice (blog, post or nothing). Never publishes; the original content
// orchestrator keeps every source, quality and identity gate.
export const EXTERNAL_SIGNAL_OPPORTUNITY='SEO_EXTERNAL_SIGNAL_CHANNEL_ADVICE_V1';
const norm=v=>String(v??'').toLocaleLowerCase('nl-NL').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const RELEVANT=/\b(afas|exact|twinfield|boekhoud\w*|koppeling\w*|factuur\w*|bedrijfsoverdracht|overdracht|digitalisering|werkinstructie\w*|procesbeschrijving\w*|kennisborging|ai act|ai assistent\w*)\b/;
const DAY=86400000;
const tokens=v=>new Set(norm(v).split(' ').filter(x=>x.length>=4));
const share=(keyword,text)=>{const k=tokens(keyword),t=tokens(text);if(!k.size)return 0;let h=0;for(const x of k)if(t.has(x))h++;return h/k.size;};
function httpsUrl(v){try{const u=new URL(String(v||''));return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
/** signals: rows of bg_externe_signalen (allowed only). keywords: DataForSEO cache rows.
 * blogSlugs: existing/pending blog slugs. owners: canonical page map. */
export function adviseExternalSignalChannels({signals=[],keywords=[],blogSlugs=[],owners=[],asOf=new Date().toISOString(),max=2}={}){
  const now=Date.parse(asOf);
  if(!Number.isFinite(now))throw new TypeError('EXTERNAL_SIGNAL_CLOCK_INVALID');
  const out=[],seen=new Set();
  for(const s of [...signals].sort((a,b)=>Date.parse(b.gepubliceerd_op||0)-Date.parse(a.gepubliceerd_op||0))){
    const text=norm(`${s.onderwerp||''} ${s.titel||''}`);
    const url=httpsUrl(s.url),pub=Date.parse(s.gepubliceerd_op||''),crawl=Date.parse(s.opgehaald_op||'');
    if(s.toegestaan!==true||!url||!RELEVANT.test(text))continue;
    if(!Number.isFinite(pub)||pub>now||now-pub>60*DAY)continue;
    if(!Number.isFinite(crawl)||crawl>now+300000||now-crawl>14*DAY||pub>crawl+300000)continue;
    if(Number(s.vertrouwen)<0.6||seen.has(url))continue;
    let best=null;
    for(const k of keywords){
      const o=share(k.zoekwoord,text);
      const vol=Number(k.zoekvolume)||0;
      if(o>=0.5&&vol>=20&&(!best||vol>best.vol))best={keyword:k.zoekwoord,vol,cpc:Number(k.cpc)||0,observed_at:k.opgehaald_op};
    }
    const ownerHit=best&&owners.some(p=>[p.primary_keyword,...(p.secondary_keywords||[])].some(a=>share(best.keyword,a)>=0.72));
    const blogHit=best&&blogSlugs.some(slug=>share(best.keyword,slug)>=0.5);
    let channel,reason;
    if(best&&!ownerHit&&!blogHit&&best.cpc>=2){channel='blog';reason='UNOWNED_SEARCH_DEMAND_WITH_DATED_SOURCE';}
    else if(best&&ownerHit){channel='website';reason='CANONICAL_OWNER_EXISTS_UPDATE_PAGE_NOT_BLOG';}
    else{channel='linkedin_company';reason=best?'SEARCH_DEMAND_ALREADY_COVERED_USE_POST':'DATED_SIGNAL_WITHOUT_MEASURED_SEARCH_DEMAND_USE_POST';}
    seen.add(url);
    out.push({channel,reason,keyword:best?.keyword||null,search_volume:best?.vol??null,cpc:best?.cpc??null,
      topic:String(s.titel||s.onderwerp||'').slice(0,200),source_url:url,source_published_at:new Date(pub).toISOString(),
      source_observed_at:new Date(crawl).toISOString(),trust:Number(s.vertrouwen)});
    if(out.length>=max)break;
  }
  return out;
}
/** Handoff rows for the existing content recommendation table (website advice is advisory only). */
export function externalSignalRecommendationRows(advice,{runDate}){
  return advice.filter(a=>a.channel==='blog'||a.channel==='linkedin_company').slice(0,1).map(a=>{
    const slug=norm(a.keyword||a.topic).replaceAll(' ','-').slice(0,100);
    return {dedupe_key:`seo-external-signal:${runDate}:${a.channel}:${slug}`,run_date:runDate,topic_key:a.keyword||a.topic,
      content_key:'seo-external:'+slug,target_channel:a.channel,
      recommendation_type:a.channel==='blog'?'seo_first_mover_intent_gap':'seo_external_signal_post',
      priority:60+Math.min(20,Math.log10((a.search_volume||0)+1)*8),status:'suggested',
      reason:`Dated external signal (${a.reason}): ${a.topic}`,
      evidence:{contract:EXTERNAL_SIGNAL_OPPORTUNITY,source_backed:true,source_kind:'market_signal',source_url:a.source_url,
        source_published_at:a.source_published_at,source_observed_at:a.source_observed_at,keyword:a.keyword,search_volume:a.search_volume,
        cpc:a.cpc,channel_reason:a.reason,cta_target:'/frisse-blik',no_auto_publish:true,
        truth_boundary:'signal and search volume prioritise a topic; they are not revenue, and the source is not our own experience'}};
  });
}
