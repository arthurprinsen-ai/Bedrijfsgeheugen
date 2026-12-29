import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPANY_LIBRARY_TOPICS as topics,companyLibraryAnchor as anchor,companyLibraryBrief as brief} from '../supabase/functions/_shared/company-library-topic.mjs';

const day=i=>new Date(Date.parse('2026-12-29T00:00:00Z')+i*86400000).toISOString().slice(0,10);
test('the library fills 60 daily posts without a repeat within 21 days',()=>{
 const posted=[];
 for(let i=0;i<60;i++){
  const next=anchor(day(i),{posted:posted.slice(-21)});
  assert.ok(next,day(i));assert.ok(!posted.slice(-21).includes(next.topic_key));
  posted.push(next.topic_key);
 }
});
test('a refused topic is skipped and the choice is stable within a day',()=>{
 const first=anchor('2026-12-29'),again=anchor('2026-12-29'),other=anchor('2026-12-29',{refused:[first.topic_key]});
 assert.deepEqual(first,again);assert.notEqual(other.topic_key,first.topic_key);
 assert.equal(anchor('2026-12-29',{posted:topics.map(x=>x.id)}),null);
 assert.equal(anchor('no date'),null);
});
test('a library topic never claims an outside source and leaves sensitive subjects out',()=>{
 const a=anchor('2026-12-29');
 assert.equal(a.source_url,null);assert.equal(a.representative_statistic,false);
 assert.match(brief(a),/niet uit een externe bron: noem geen bron, onderzoek, cijfer of klantvoorbeeld/);
 assert.ok(!topics.some(x=>/verzuim|personeelsdossier|teamdynamiek|arbeidsveiligheid/i.test(x.name)));
});
