import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildVerifiedCompanyMetricSnapshots} from '../supabase/functions/_shared/linked-company-analytics.mjs';

const org='18234216',urn='urn:li:share:7542485616727576576';
// Real publication time and the real six-hour schedule (00:18, 06:18, 12:18, 18:18 UTC).
const published='2026-12-26T07:05:05.132Z';
const post={tenant_id:'bedrijfsgeheugen',post_id:'linkedin-company:'+urn,platform:'linkedin',channel_kind:'linkedin_company',external_post_id:urn,published_at:published};
const proof={tenant_id:'canonical',channel:'linkedin_company',status:'LIVE_PROVEN',external_id:urn,live_proven_at:published,
  evidence:{provider_truth_verified:true,author_urn:'urn:li:organization:'+org,linkedin_readback:{id:urn,author:'urn:li:organization:'+org}}};
const observe=at=>({tenant_id:'bedrijfsgeheugen',metric_date:at.slice(0,10),source_key:'linkedin_company_post:'+urn,quality:'PROVIDER_OBSERVED_UNLINKED',source_observed_at:at,
  metrics:{post_id:urn,share_impression_count:5,share_like_count:0,share_comment_count:0,share_clicks_count:0},
  evidence:{source:'windsor.ai',provider:'linkedin',connector:'linkedin_organic',scope:'post-snapshot',provider_post_urn:urn,account_id:org}});
const capture=at=>buildVerifiedCompanyMetricSnapshots({observations:[observe(at)],publicationProofs:[proof],ownedPosts:[post],now:new Date(at),measurementWindowsOnly:true})[0];

test('the first kept 24-hour measurement of a morning post is one the judge accepts',()=>{
  const runs=[];
  for(let t=Date.parse('2026-12-26T12:18:09Z');t<=Date.parse('2026-12-29T18:18:09Z');t+=6*3600000)runs.push(new Date(t).toISOString());
  const kept=new Map();
  for(const at of runs){const row=capture(at);if(row&&!kept.has(row.source_event_id))kept.set(row.source_event_id,row);}
  const day=[...kept.values()].find(r=>r.metrics.measurement_window_hours===24);
  assert.equal(day.observed_at,'2026-12-27T12:18:09.000Z');
  assert.ok(day.metrics.post_age_hours>=24&&day.metrics.post_age_hours<=36);
  assert.deepEqual([...kept.values()].map(r=>r.metrics.measurement_window_hours).sort(),[24,48,72]);
});

test('every publication minute reaches the 24-hour window on the six-hour schedule',()=>{
  // One provider run falls inside any six-hour span, so the window may not be shorter than that.
  for(let offset=0;offset<360;offset+=5){
    const ages=[];for(let age=offset/60;age<48;age+=6)ages.push(age);
    const hit=ages.map(age=>capture(new Date(Date.parse(published)+age*3600000).toISOString())).find(r=>r?.metrics.measurement_window_hours===24);
    assert.ok(hit,'offset '+offset);assert.ok(hit.metrics.post_age_hours>=24);
  }
});

test('too young stays too young; the later windows are unchanged',()=>{
  const at=h=>capture(new Date(Date.parse(published)+h*3600000).toISOString())?.metrics.measurement_window_hours;
  assert.equal(at(23.2),undefined);assert.equal(at(24),24);assert.equal(at(30),24);assert.equal(at(31),undefined);
  assert.equal(at(42),48);assert.equal(at(54),48);assert.equal(at(66),72);assert.equal(at(78),72);
});

test('the judge still requires 24 to 36 hours',async()=>{
  const sql=await readFile(new URL('../supabase/migrations/20261124063938_original_social_analyst_variant_rotation_and_proof.sql',import.meta.url),'utf8');
  assert.match(sql,/between p\.published_at\+interval '24 hours' and p\.published_at\+interval '36 hours'/);
});
