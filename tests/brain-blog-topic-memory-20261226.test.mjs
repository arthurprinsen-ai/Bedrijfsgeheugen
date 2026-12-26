import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blogHistoryDates,blogTopicTokens,markRepeatedBlogTopics,sameBlogTopic} from '../supabase/functions/_shared/blog-topic-repeat-guard.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sql=read('supabase/migrations/20261226140000_blog_topic_memory_v1.sql');
const orchestrator=read('supabase/functions/powerhouse-content-orchestrator/index.ts');
const workflow=read('.github/workflows/powerhouse-daily-blog.yml');
const guard=read('supabase/functions/_shared/blog-topic-repeat-guard.mjs');
const used=['api_koppelingen_boekhouding','bedrijfssystemen_integration','twinfield'].map(topic_key=>({topic_key}));

test('historical replay: renamed variants of a used subject are repeats',()=>{
  for(const topic of ['api_koppelingen_boekhouding','api_koppelingen_boekhoudpakket','api koppeling laten maken','Exact en boekhouding','api_koppelingen_en_ai_inboekingen','bedrijfsgeheugen.integration_services','twinfield api'])
    assert.equal(markRepeatedBlogTopics([{topic_key:topic}],used)[0].blog_topic_recent,true,topic);
});
test('new subjects stay available, also when they share the word bedrijfs',()=>{
  for(const topic of ['werkinstructies','Arbeidsmarkt','AFAS','Bedrijfsoverdracht','Bedrijfsregisters'])
    assert.equal(markRepeatedBlogTopics([{topic_key:topic}],used)[0].blog_topic_recent,undefined,topic);
  assert.equal(sameBlogTopic('Bedrijfsoverdracht','Bedrijfsregisters'),false);
});
test('a brand name alone is no subject and history covers 60 earlier days',()=>{
  assert.deepEqual(blogTopicTokens('bedrijfsgeheugen.nl'),[]);
  assert.equal(markRepeatedBlogTopics([{topic_key:'bedrijfsgeheugen.nl'}],[])[0].blog_topic_recent,true);
  const days=blogHistoryDates('2026-12-26');
  assert.deepEqual([days.length,days[0],days.at(-1)],[60,'2026-12-25','2026-10-27']);
});
test('SQL and JavaScript use the same stop words, prefix and threshold',()=>{
  const words=text=>[...text.matchAll(/'([a-z]+)'/g)].map(m=>m[1]).sort();
  assert.deepEqual(words(sql.match(/w not in \(([\s\S]*?)\)/)[1]),words(guard.match(/new Set\(\[([\s\S]*?)\]\)/)[1]));
  assert.ok(sql.includes("'^bedrijfs(?=.)'")&&guard.includes('/^bedrijfs(?=.)/'));
  assert.ok(sql.includes('>=0.5')&&guard.includes('>=0.5'));
  assert.ok(sql.includes('left(w,7)')&&guard.includes('slice(0,7)'));
});
test('the blog lane reads its history before choosing and holds when history is unknown',()=>{
  const load=orchestrator.indexOf("in('run_date',blogHistoryDates(runDate))");
  assert.ok(load>0&&load<orchestrator.indexOf('pickRecommendation(recs,pending.channel)'));
  assert.match(orchestrator,/blogHistoryError\?recs\.map\(\(rec:any\)=>\(\{\.\.\.rec,blog_topic_recent:true\}\)\)/);
  assert.match(orchestrator,/if \(row\?\.blog_topic_recent === true\) return false;/);
});
test('the publisher dispatches every required check on the synced head and keeps protected auto-merge',()=>{
  const heal=workflow.slice(workflow.indexOf('- name: Self-heal required checks'),workflow.indexOf('- name: Reconcile merged daily blog'));
  const sync=heal.indexOf('/update-branch'),testRun=heal.indexOf('gh workflow run required-test.yml'),codeql=heal.indexOf('gh workflow run codeql.yml --ref "$branch"');
  assert.ok(sync>0&&sync<testRun&&testRun<codeql&&codeql<heal.lastIndexOf('gh pr merge "$pr" --auto --squash'));
  assert.ok(heal.includes('expected_head_sha="$head_sha"'));
  assert.doesNotMatch(heal,/--admin|--force(?!-)/);
});
