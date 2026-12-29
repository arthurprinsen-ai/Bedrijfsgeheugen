import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts','utf8');
const cut=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)+1));
const js=(cut('function recommendationEligible(','function pickRecommendation(')+cut('function pickRecommendation(','function personalFinalCopyValid('))
 .replace(/\((row|recs|r):any(\[\])?, channel:string(, excludedRecommendationIds:string\[\]=\[\])?\)/g,(_,name,_2,rest)=>`(${name}, channel${rest?', excludedRecommendationIds=[]':''})`);
const {pick}=new Function('clean','classifyCurrentSource','recommendationScore','PERSONAL_CONTRACT','INTERNAL_BLOG_TYPES','DEVELOPER_INTENT',js+';return {pick:pickRecommendation};')
 (v=>String(v??'').trim(),()=>({ok:true}),r=>r.priority,'x',/$^/,/$^/);
const rec=(recommendation_id,priority,evidence)=>({recommendation_id,priority,status:'suggested',target_channel:'linkedin_company',evidence});
const duplicate=rec('knowledge',99,{source_backed:true}),bikes=rec('bike-lights',60,{source_backed:true,no_auto_publish:true}),pattern=rec('turnaround',99,{});

test('29 December: advice that forbids automatic publication is never chosen for the company page',()=>{
 assert.equal(pick([bikes],'linkedin_company'),null);
 assert.equal(pick([bikes,duplicate,pattern],'linkedin_company').recommendation_id,'knowledge');
 assert.equal(pick([bikes,duplicate,pattern],'linkedin_company',['knowledge']).recommendation_id,'turnaround');
});
test('a replacement topic also skips every topic that was already refused today',()=>{
 assert.match(source,/pickRecommendation\(recs,pending\.channel,requiredRecommendationId\?\[requiredRecommendationId,\s+\.\.\.\(Array\.isArray\(pending\.delivery_evidence\?\.rejected_recommendation_ids\)/);
});
