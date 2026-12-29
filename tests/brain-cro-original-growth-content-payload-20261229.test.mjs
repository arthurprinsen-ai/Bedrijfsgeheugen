import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeBehaviorEvent} from '../tools/seo-growth/normalize-observation.mjs';
import {normalizeGrowthEventForDataHub,normalizeGrowthOutcome,growthEventIdempotencyKey} from '../tools/seo-growth/datahub-contract.mjs';
const base={event_id:'example-event',event_type:'primary_cta_click',canonical:'https://www.bedrijfsgeheugen.nl/zelfscan',occurred_at:'2026-12-29T12:00:00Z',source:'linkedin',medium:'social',campaign:'linkedin_personal',attribution_root:'a2644fc7-a633-4c69-b4b0-6cab16a41880',content_type:'page',channel:'website'};
function bridge(input){const o=normalizeBehaviorEvent(input);return normalizeGrowthEventForDataHub({event_id:o.event_id,event_type:o.event_type,canonical:o.canonical,source:o.source,medium:o.medium,campaign:input.campaign,occurred_at:o.occurred_at,attribution_root_key:o.attribution_root,content_id:o.content_id,content_type:o.content_type,channel:o.channel});}
// bg_growth_ingest_event writes p_event->'payload', not its top-level content_id/channel;
// learning_export reads growth_events.payload.content_id. Test the actual producer shape.
test('safe original CMS identity reaches exactly the persistent payload without replacing attribution root',()=>{
 const o=bridge({...base,content_id:'cms:cta.advies:v3'});
 assert.deepEqual(o.payload,{content_id:'cms:cta.advies:v3',content_type:'page',channel:'website'});
 assert.equal(o.attribution_root_key,base.attribution_root);assert.equal(o.campaign,'linkedin_personal');
 assert.equal(growthEventIdempotencyKey(o),growthEventIdempotencyKey(base));
});
test('blog identity safely mirrors only for its matching public canonical',()=>{
 const o=bridge({...base,canonical:'https://www.bedrijfsgeheugen.nl/blog/voorbeeld/',content_id:'blog:voorbeeld',content_type:'blog'});
 assert.deepEqual(o.payload,{content_id:'blog:voorbeeld',content_type:'blog',channel:'website'});
});
for(const [label,extra] of [['no content id',{}],['raw value',{content_id:'qa@example.invalid'}],['mismatched blog slug',{content_id:'blog:andere',content_type:'blog'}],['unconsented source',{content_id:'cms:cta.advies:v3',source:'website',medium:'unattributed'}],['unknown channel',{content_id:'cms:cta.advies:v3',channel:'arbitrary'}],['missing consent-derived medium',{content_id:'cms:cta.advies:v3',medium:''}] ]){
 test(`${label} does not add a persisted identity`,()=>assert.equal(bridge({...base,...extra}).payload?.content_id,undefined));
}
test('untrusted input payload is not copied into storage',()=>{
 const o=normalizeGrowthEventForDataHub({...base,content_id:'cms:cta.advies:v3',payload:{free_text:'example'}});
 assert.equal(o.payload?.free_text,undefined);
});
test('existing payment and outcome authority is not promoted by content metadata',()=>{
 const o=normalizeGrowthOutcome({outcome_id:'test',stage:'appointment',attribution_root_key:base.attribution_root,occurred_at:base.occurred_at,revenue_eur:0,content_id:'cms:cta.advies:v3'});
 assert.equal(o.stage,'appointment');assert.equal(o.revenue_eur,0);
 const sql=readFileSync('supabase/migrations/20261029174600_growth_cta_alias_truth_and_idempotent_backfill.sql','utf8');
 assert.match(sql,/coalesce\(p_event->'payload','\{\}'::jsonb\)/);assert.match(sql,/on conflict\(event_id\) do nothing/);
});
