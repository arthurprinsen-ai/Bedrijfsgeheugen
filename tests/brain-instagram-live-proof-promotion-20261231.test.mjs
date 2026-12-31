import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {INSTAGRAM_LIVE_PROOF_BATCH,instagramLiveProofCandidate as candidate,instagramLiveProof as prove} from '../supabase/functions/_shared/instagram-live-proof-promotion.mjs';
import {identifyOriginalPublicationHandoff as handoff} from '../supabase/functions/_shared/original-publication-metric-handoff.mjs';
const publisher=readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
const id='18463441321192321',expectedUsername='bedrijfsgeheugen.nl';
const row={channel:'instagram',status:'PUBLISHED',publication_date:'2026-12-28',external_id:id,
 evidence:{provider_truth_verified:true,provider_post_id:id}};
const media={id,username:expectedUsername,permalink:'https://www.instagram.com/reel/DhfI6ufR8W6/',timestamp:'2026-12-28T09:05:29+0000'};

test('a second exact Meta readback proves the post live and keeps its permalink',()=>{
 const proof=prove(row,media,{expectedUsername});
 assert.equal(proof.verified,true);
 assert.equal(proof.permalink,media.permalink);
 assert.equal(proof.evidence.provider_published_at,'2026-12-28T09:05:29.000Z');
 assert.equal(proof.evidence.republish_forbidden,true);
});
test('nothing is promoted without the original readback, a Meta ID and status PUBLISHED',()=>{
 for(const bad of [{status:'BLOCKED'},{status:'SKIPPED'},{status:'LIVE_PROVEN'},{channel:'linkedin_personal'},
  {external_id:'6aa8fefff39a25eb7b6cd2f8'},{external_id:null},{evidence:{}},
  {evidence:{provider_truth_verified:'true',provider_post_id:id}},
  {evidence:{provider_truth_verified:true,provider_post_id:'18021976541988315'}}]){
  assert.equal(candidate({...row,...bad}).eligible,false,JSON.stringify(bad));
  assert.equal(prove({...row,...bad},media,{expectedUsername}).verified,false);
 }
});
test('another post, owner, day or link never counts as proof',()=>{
 for(const bad of [{id:'18021976541988315'},{username:'arthurprinsen'},{username:''},{permalink:''},
  {permalink:'https://example.com/reel/x/'},{timestamp:'2026-12-27T09:05:29+0000'},{timestamp:''}])
  assert.equal(prove(row,{...media,...bad},{expectedUsername}).verified,false,JSON.stringify(bad));
 assert.equal(prove(row,media,{}).verified,false);
});
test('the day is judged in Amsterdam time',()=>{
 const late={...media,timestamp:'2026-12-27T23:30:00+0000'};
 assert.equal(prove(row,late,{expectedUsername}).verified,true);
});
test('replay 28 December: the stored metric links only after live proof',()=>{
 const post={tenant_id:'bedrijfsgeheugen',post_id:id,external_post_id:id,channel_kind:'instagram_company',platform:'instagram',published_at:'2026-12-28T09:05:29Z'};
 const snapshot={tenant_id:'bedrijfsgeheugen',post_id:id,source:'composio-instagram',data_quality:'OBSERVED',
  source_event_id:'composio:instagram:'+id+':2026-12-31T06',observed_at:'2026-12-31T06:18:11Z',metrics:{views:12,reach:3,likes:0}};
 const ob={...row,tenant_id:'canonical',published_at:'2026-12-28T09:05:35Z',live_proven_at:null,metrics:{}};
 const now='2026-12-31T09:00:00Z';
 assert.equal(handoff(ob,[post],[snapshot],now).reason,'ORIGINAL_NOT_LIVE_PROVEN');
 const linked=handoff({...ob,status:'LIVE_PROVEN',live_proven_at:'2026-12-31T08:55:00Z'},[post],[snapshot],now);
 assert.equal(linked.reason,'VERIFIED_MATURED_PROVIDER_METRIC');
 assert.equal(linked.patch.learned_at,null);
});
test('the audit only reads Meta, stays bounded and cannot publish',()=>{
 const start=publisher.indexOf('async function promoteInstagramLiveProof');
 const body=publisher.slice(start,publisher.indexOf('Deno.serve(async (req)',start));
 assert.ok(start>0);
 assert.ok(INSTAGRAM_LIVE_PROOF_BATCH<=3);
 assert.match(body,/INSTAGRAM_GET_IG_MEDIA/);
 assert.doesNotMatch(body,/INSTAGRAM_POST_|consumePublishCapability|issuePublishCapability|net\.http_post/);
 const call=publisher.indexOf('instagram_live_proof = await promoteInstagramLiveProof(db,runDate)');
 assert.ok(call>publisher.indexOf('if (!publishOnly) {')&&call<publisher.indexOf("if (mode === 'audit_only') return json"));
});
