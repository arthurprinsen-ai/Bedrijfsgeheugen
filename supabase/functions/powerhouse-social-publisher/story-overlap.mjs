// Supplement exact hashes and the transactional global claim. Include removed and reserved stories.
const groups=[
  /^(?:directeur\w*|director\w*|ceo|coo|executive\w*)$/,
  /^(?:werv\w*|aannem\w*|aanstelling\w*|hire|hiring|recruit\w*|appointment\w*)$/,
  /^(?:beslis\w*|besluit\w*|decid\w*|decision\w*)$/,
  /^(?:week|weken|weekly)$/,
  /^(?:meten|gemeten|toets\w*|onderzoek\w*|bijhouden|measure\w*|track\w*|assess\w*)$/,
  /^(?:medewerker\w*|employees?|staff)$/,
  /^(?:brandjes|firefighting|fires)$/,
  /^(?:order\w*|bestell\w*)$/,
  /^(?:verbinding\w*|connection\w*|timeout\w*)$/,
  /^(?:bevestig\w*|confirm\w*|acknowledg\w*)$/,
  /^(?:magazijn\w*|warehouse\w*)$/,
  /^(?:offerte\w*|quotations?|quotes?)$/,
  /^(?:herinner\w*|remind\w*)$/,
  /^(?:opvolg\w*|followup)$/,
  /^(?:factu\w*|invoic\w*)$/,
  /^(?:betaling\w*|payment\w*)$/
];
function tokens(s){
  const words=s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  return new Set(words.filter(w=>w.length>=5));
}
function concepts(s){
  const words=s.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  return new Set(groups.flatMap((r,i)=>words.some(w=>r.test(w))?[i]:[]));
}
export function findRepeat(body,rows){
  const candidate=tokens(body),topics=concepts(body);
  const history=rows.map(row=>({row,words:tokens(row.normalized_text)}));
  const freq=new Map();
  for(const {words} of history)for(const w of words)freq.set(w,(freq.get(w)||0)+1);
  for(const {row,words} of history){
    const shared=[...candidate].filter(w=>words.has(w));
    const rare=shared.filter(w=>w.length>=6&&freq.get(w)<=Math.max(3,history.length*.05));
    const paired=rare.length>=3&&rare.some((w,i)=>rare.slice(i+1).some(v=>
      Math.abs([...candidate].indexOf(w)-[...candidate].indexOf(v))<=2&&
      Math.abs([...words].indexOf(w)-[...words].indexOf(v))<=2));
    const sourcePair=rare.some(w=>{
      const i=[...candidate].indexOf(w),j=[...words].indexOf(w);
      const next=[...candidate][i+1];
      return next&&next===[...words][j+1]&&freq.get(next)<=Math.max(3,history.length*.05);
    });
    const other=concepts(row.normalized_text);
    const common=[...topics].filter(k=>other.has(k)).length;
    if((common>=3&&paired&&rare.length>=3&&shared.length>=7)||
       (common>=4&&common>=.75*Math.max(topics.size,other.size)&&(rare.length>=2||sourcePair))||
       (paired&&rare.length>=6&&shared.length>=10&&shared.length>=.28*Math.min(candidate.size,words.size))){
      return {reservation:row.reservation_key,date:row.publication_date,channel:row.channel,
        shared,rare,common};
    }
  }
  return null;
}
export async function guardPersonalStory(db,runDate,body){
  const since=new Date(Date.parse(runDate+'T00:00:00Z')-90*86400000).toISOString().slice(0,10);
  const {data,error,count}=await db.from('powerhouse_publication_uniqueness_v1')
    .select('reservation_key,publication_date,channel,normalized_text',{count:'exact'})
    .eq('tenant_id','canonical').in('channel',['linkedin_personal','linkedin_company'])
    .neq('state','provider_rejected').gte('publication_date',since).lte('publication_date',runDate)
    .neq('reservation_key','claim:'+runDate+':linkedin_personal')
    .order('publication_date',{ascending:false}).limit(500);
  if(error||!Array.isArray(data)||!data.length||count!==data.length||
    data.some(r=>!r?.normalized_text?.trim()))throw Error('GLOBAL_POST_UNIQUENESS_RPC:PERSONAL_HISTORY_INCOMPLETE');
  const hit=findRepeat(body,data);
  if(hit)throw Error('GLOBAL_POST_DUPLICATE_BLOCKED:STORY_FAMILY_DUPLICATE:'+JSON.stringify({
    matched_reservation_key:hit.reservation,matched_channel:hit.channel,matched_publication_date:hit.date,
    shared_concepts:hit.common,shared_rare_words:hit.rare.length
  }));
}
