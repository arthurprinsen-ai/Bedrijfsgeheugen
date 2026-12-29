/** One blog subject per 60 days. A recommendation keeps its score every day, so without this
 *  memory the same forecast won every day: three subjects in the 60 days to 26 December 2026.
 *  SQL twin: public.powerhouse_blog_topic_tokens_v1 and public.powerhouse_same_blog_topic_v1. */
export const BLOG_TOPIC_REPEAT_DAYS=60;
const STOP=new Set(['een','het','van','voor','met','aan','bij','the','and','for','mkb','laten','maken','naar','over','en','de','of','in','op','te','nl','geheugen']);
export function blogTopicTokens(topic){
 const words=String(topic??'').toLowerCase().split(/[^a-z0-9]+/);
 return [...new Set(words.map(w=>w.replace(/^bedrijfs(?=.)/,'')).filter(w=>w.length>=2&&!STOP.has(w)).map(w=>w.slice(0,7)))].sort();
}
/** A name without words of its own (only the brand) is no subject and counts as repeated. */
export function sameBlogTopic(a,b){
 const left=blogTopicTokens(a),right=blogTopicTokens(b);
 if(!left.length||!right.length)return true;
 return left.filter(t=>right.includes(t)).length/Math.min(left.length,right.length)>=0.5;
}
export function blogHistoryDates(runDate){
 const today=Date.parse(runDate+'T12:00:00Z');
 if(!Number.isFinite(today))throw new TypeError('BLOG_TOPIC_RUN_DATE_INVALID');
 return Array.from({length:BLOG_TOPIC_REPEAT_DAYS},(_,i)=>new Date(today-(i+1)*86400000).toISOString().slice(0,10));
}
/** Marks, never deletes: other channels keep using the same recommendation. */
export function markRepeatedBlogTopics(recommendations,historyRows){
 const recent=[...new Set((historyRows||[]).map(row=>String(row?.topic_key??'').trim()).filter(topic=>blogTopicTokens(topic).length))];
 return (recommendations||[]).map(rec=>!blogTopicTokens(rec?.topic_key).length||recent.some(topic=>sameBlogTopic(topic,rec?.topic_key))
  ?{...rec,blog_topic_recent:true}:rec);
}
/** Words that name the form of an article, not its subject. */
const FORMAT_WORDS=new Set(['voorbee','templat','sjabloo','stappen','praktis','checkli','handlei','uitleg','gratis','tips']);
export function blogKeywordTokens(keyword){
 return blogTopicTokens(keyword).filter(t=>!FORMAT_WORDS.has(t));
}
/** Forecast names differ in wording and language ("werkprocessen_documentatie",
 *  "operational_docs_and_work_instructions") while all three led to an article on "werkinstructie".
 *  So the search question behind a forecast is compared with the keywords earlier articles covered. */
export function blogSearchText(rec){
 const strategy=rec?.evidence?.research_strategy||{};
 return [rec?.topic_key,strategy.predicted_event,strategy.predicted_question,strategy.predicted_search_intent]
  .map(part=>String(part??'')).join(' ');
}
export function markCoveredBlogKeywords(recommendations,artifactRows){
 const covered=(artifactRows||[]).map(row=>blogKeywordTokens(row?.generation_evidence?.focus_keyword)).filter(t=>t.length);
 return (recommendations||[]).map(rec=>{
  const words=new Set(blogTopicTokens(blogSearchText(rec)));
  return covered.some(tokens=>tokens.every(t=>words.has(t)))?{...rec,blog_topic_recent:true}:rec;
 });
}
