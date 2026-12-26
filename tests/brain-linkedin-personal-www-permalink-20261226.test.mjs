import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync('supabase/functions/powerhouse-social-publisher/index.ts','utf8');
const begin=source.indexOf('async function originalLinkedInPersonalPublicReadback(');
const helper=source.slice(begin,source.indexOf('async function reconcileExistingProviderTruth(',begin));
const old=readFileSync('supabase/migrations/20261207134500_linkedin_personal_registry_source_and_time_alignment.sql','utf8');
const sql=readFileSync('supabase/migrations/20261226173000_linkedin_personal_www_permalink_v1.sql','utf8').replace(/^--.*\n/gm,'').trim();
const urn='urn:li:share:7542186071263211520',canonical='https://www.linkedin.com/feed/update/'+urn+'/';
const body='I believe an annual strategy is too slow on its own for decisions companies and governments face now. A plan can offer direction, but its assumptions can be outdated tomorrow.\n\nA strategy should give decisions a direction, not protect assumptions from scrutiny.';
const post={success:true,description:body,date_published:'2026-12-25T11:14:46.650Z',
  author:{name:'Arthur Prinsen Power BI Data Consultant',url:'https://nl.linkedin.com/in/arthurprinsen/en'},
  url:'https://www.linkedin.com/posts/arthurprinsen_i-believe-an-annual-strategy-is-too-slow-activity-7542186072189943808-BnjZ'};
async function read(change={}){
  const db={from:name=>({select(){return this;},eq(){return this;},maybeSingle:async()=>({data:name==='brain_records'?{result:{user_id:'u'}}:{body},error:null})})};
  const fn=new Function('clean','jsonObject','secret','COMPOSIO_BASE','fetch',helper+';return originalLinkedInPersonalPublicReadback;')(
    v=>String(v??'').trim(),x=>x,async()=>'key','https://example.test',
    async()=>({ok:true,json:async()=>({successful:true,data:{...post,...change}})}));
  return fn(db,urn,'2026-12-25',canonical);
}

test('the English post with a www address is proven, country and bare hosts still are',async()=>{
  for(const host of ['www.','nl.','']){
    const out=await read({url:post.url.replace('www.',host),author:{...post.author,url:post.author.url.replace('nl.',host)}});
    assert.equal(out.ok,true,host);
  }
});
test('another host, author, text or day is still refused with a stored reason',async()=>{
  for(const change of [
    {url:post.url.replace('www.','evil.')},{url:post.url.replace('www.linkedin.com','www.linkedin.com.example.org')},
    {url:post.url.replace('arthurprinsen_','someoneelse_')},{url:post.url.replace('https:','http:')},
    {author:{...post.author,url:'https://www.linkedin.com/in/someone-else/'}},
    {description:body+' Extra.'},{date_published:'2026-12-24T11:14:46.650Z'}]){
    const out=await read(change);
    assert.equal(out.ok,false,JSON.stringify(change));
    assert.equal(out.reason,'PUBLIC_LINKEDIN_AUTHOR_COPY_DATE_OR_PERMALINK_MISMATCH');
  }
  assert.match(source,/independent_public_readback_reason:clean\(verifiedPublicPage\?\.reason\)\|\|null/);
  assert.match(source,/for\(const staleKey of \[[^\]]*'independent_public_readback_reason'[^\]]*\]\)delete evidence/);
});
test('the database rule changes only the host part of the two address checks',()=>{
  const start=old.search(/CREATE OR REPLACE FUNCTION public\.powerhouse_linkedin_personal_published_at_v1/);
  const before=old.slice(start,start+old.slice(start).indexOf('$function$;')+'$function$;'.length);
  const back=sql.replaceAll('((www|[a-z]{2})\\.)?linkedin','([a-z]{2}\\.)?linkedin');
  assert.equal(sql.split('((www|[a-z]{2})\\.)?linkedin').length-1,2);
  assert.equal(back,before);
});
