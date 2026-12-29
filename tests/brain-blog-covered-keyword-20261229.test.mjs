import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blogKeywordTokens,markCoveredBlogKeywords,markRepeatedBlogTopics} from '../supabase/functions/_shared/blog-topic-repeat-guard.mjs';
const orchestrator=readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url),'utf8');
const rec=(topic_key,predicted_event='',predicted_question='',predicted_search_intent='')=>({topic_key,evidence:{research_strategy:{predicted_event,predicted_question,predicted_search_intent}}});
const article=focus_keyword=>({generation_evidence:{focus_keyword}});
// Wording of the forecasts chosen on 27, 28 and 29 December 2026.
const day28=rec('werkprocessen_documentatie','Increase in searches of work-instruction templates','Where to find practical werkinstructie voorbeelden','SME managers looking for werkinstructies');
const day29=rec('operational_docs_and_work_instructions',"Rapid uptick in SMB searches for 'werkinstructie' and 'werkinstructies voorbeeld'",'Where can we find easy templates and examples for work instructions?','download templates');
const recent=(recs,topics,articles)=>markCoveredBlogKeywords(markRepeatedBlogTopics(recs,topics.map(topic_key=>({topic_key}))),articles).map(r=>r.blog_topic_recent===true);

test('historical replay: the topic name alone missed the repeat, the covered keyword finds it',()=>{
  const topics=['werkinstructies_en_kennismanagement_product-market-fit'];
  assert.deepEqual(recent([day28,day29],topics,[]),[false,false]);
  assert.deepEqual(recent([day28,day29],topics,[article('werkinstructie maken')]),[true,true]);
});
test('other subjects stay available',()=>{
  const others=[rec('AFAS','demand for AFAS integrations','Should we adopt the AFAS-Nedap standard koppeling?'),rec('Fraude en financiële criminaliteit','','What is changing?')];
  assert.deepEqual(recent(others,[],[article('werkinstructie voorbeeld'),article('AI koppelen aan boekhouding')]),[false,false]);
});
test('a keyword with only form words, or no keyword, never blocks',()=>{
  assert.deepEqual(blogKeywordTokens('gratis voorbeeld template maken'),[]);
  assert.deepEqual(recent([day28],[],[article('praktisch voorbeeld'),article(null),{generation_evidence:null},{}]),[false]);
});
test('every distinctive keyword word must be present',()=>{
  const r=rec('AI Act en mkb','','What is changing around AI Act?');
  assert.deepEqual(recent([r],[],[article('AI koppelen aan boekhouding')]),[false]);
});
test('the orchestrator reads both histories and holds when either is unknown',()=>{
  assert.match(orchestrator,/powerhouse_content_artifacts'\)\.select\('run_date,generation_evidence'\)/);
  assert.match(orchestrator,/blogHistoryError=topicHistoryError\|\|articleHistoryError/);
  assert.match(orchestrator,/markCoveredBlogKeywords\(markRepeatedBlogTopics\(/);
});
