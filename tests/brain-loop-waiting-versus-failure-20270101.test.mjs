import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readBoundedPages,tagDuePostsWithObservedWindows} from '../supabase/functions/_shared/social-learning-due-evidence.mjs';

const raw=await readFile(new URL('../supabase/migrations/20270101100000_loop_waiting_versus_failure_v1.sql',import.meta.url),'utf8');
const sql=raw.replace(/--[^\n]*/g,'');
const fn=name=>{const i=sql.toLowerCase().indexOf('create or replace function public.'+name);assert.ok(i>=0,name);
  return sql.slice(i,sql.indexOf('$function$;',i));};
const refresh=fn('powerhouse_refresh_loop_assurance_v1');
const wait=fn('powerhouse_loop_wait_evidence_v1');

test('a waiting loop is amber, never green, and the guard verdict is kept',()=>{
  const amber=refresh.indexOf("v_guard_pass is false and v_wait->>'waiting'='true'");
  const red=refresh.indexOf('elsif v_guard_pass is false then');
  assert.ok(amber>0&&red>amber);
  assert.match(refresh.slice(amber,red),/v_status:='AMBER'/);
  assert.doesNotMatch(refresh.slice(amber,red),/GREEN/);
  assert.doesNotMatch(refresh,/v_guard_pass\s*:=/);
  assert.match(wait,/v_waiting boolean := false/);
  assert.match(wait,/'is_not_success',true/);
});
test('infrastructure failures are judged before any waiting claim',()=>{
  const amber=refresh.indexOf("v_wait->>'waiting'='true'");
  for(const reason of ['receipt synchronization failed','scheduler missing or inactive','runtime evidence stale beyond'])
    assert.ok(refresh.indexOf(reason)>0&&refresh.indexOf(reason)<amber,reason);
});
test('every waiting claim has an end and missing evidence fails closed',()=>{
  assert.match(wait,/v_oldest>=v_day-90/);
  assert.match(wait,/'next_verified_deadline'\)::timestamptz>p_now/);
  assert.match(wait,/p_now<v_deadline/);
  assert.match(wait,/run_date<v_day-14/);
  assert.match(wait,/v_last_live>=p_now-interval '45 days'/);
  assert.equal((wait.match(/v_waiting := coalesce\(/g)||[]).length,4);
});
test('old proof gaps stay counted, recent ones stay red',()=>{
  assert.match(refresh,/'recent_overdue'\)::integer,0\)>0/);
  assert.match(refresh,/'historical_overdue'\)::integer,0\)>0/);
  assert.doesNotMatch(fn('powerhouse_content_handoff_backlog_v1'),/\b(update|insert|delete)\b/);
});
test('unknown cost stays empty and a blog reading claims no effect',()=>{
  assert.match(fn('powerhouse_record_unmeasured_action_economics_v1'),/a\.action_id,null,null,null,/);
  const blog=fn('powerhouse_analyse_blog_windows_v1');
  assert.match(blog,/'effect_claimed',false,'learning_claimed',false/);
  assert.match(blog,/NO_CONCLUSION_LOW_SAMPLE/);
});
test('no scheduler, table or public access is added',()=>{
  assert.doesNotMatch(sql,/cron\.schedule|create\s+table|create\s+trigger/i);
  assert.equal(/grant[^;]*\b(anon|authenticated)\b/i.test(sql),false);
});

const rows=(n,make)=>Array.from({length:n},(_,i)=>make(i));
const pager=all=>async(from,to)=>all.slice(from,to+1);
test('an old measured window is found behind many newer observations',async()=>{
  const urn='urn:li:share:7526540509071278080',published='2026-11-12T07:04:54.909Z';
  const old={tenant_id:'canonical',post_id:'old',observed_at:'2026-11-13T06:18:00Z',data_quality:'OBSERVED_PARTIAL_SCOPE',
    source:'composio-linkedin',source_event_id:`composio:linkedin:${urn}:2026-11-13T06:00:00.000Z`,
    metrics:{reactions:6,metric_scope:'reactions_only',views_unavailable:true}};
  const newer=rows(1503,i=>({tenant_id:'canonical',post_id:'new'+i,observed_at:'2026-12-31T00:00:00Z',data_quality:'OBSERVED',metrics:{}}));
  const due=[{postId:'old',tenantId:'canonical',externalPostId:urn,publishedAt:published,dueWindow:24,channelKind:'linkedin_personal',platform:'linkedin'}];
  const read=await readBoundedPages(pager([...newer,old]));
  assert.equal(read.complete,true);
  assert.equal(tagDuePostsWithObservedWindows(due,read.rows,{coverageComplete:read.complete})[0].hasWindowSnapshot,true);
  assert.notEqual(tagDuePostsWithObservedWindows(due,newer.slice(0,900),{coverageComplete:false})[0].hasWindowSnapshot,true);
});
test('a full last page is never reported as complete',async()=>{
  assert.equal((await readBoundedPages(pager(rows(20,i=>i)),{pageSize:5,maxPages:3})).complete,false);
  assert.equal((await readBoundedPages(pager(rows(12,i=>i)),{pageSize:5,maxPages:3})).rows.length,12);
});
