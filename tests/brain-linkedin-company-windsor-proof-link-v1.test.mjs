import test from 'node:test';
import assert from 'node:assert/strict';
import {buildVerifiedCompanyMetricSnapshots} from '../supabase/functions/_shared/linked-company-analytics.mjs';
import {selectMeasuredNextPostTest} from '../supabase/functions/_shared/measured-next-post-challenger.mjs';
import {identifyOriginalPublicationHandoff} from '../supabase/functions/_shared/original-publication-metric-handoff.mjs';
import {companyCampaignCandidate,confirmedCompanyCampaign} from '../supabase/functions/_shared/verified-company-publication-registry.mjs';
const now=new Date('2026-10-24T17:00:00Z');
const urn='urn:li:share:7519277505673986048',account='18234216';
const proof={tenant_id:'canonical',channel:'linkedin_company',status:'LIVE_PROVEN',external_id:urn,
 live_proven_at:'2026-10-23T06:04:20Z',
 evidence:{provider_truth_verified:true,author_urn:'urn:li:organization:'+account,
  linkedin_readback:{id:urn,author:'urn:li:organization:'+account}}};
const post={tenant_id:'bedrijfsgeheugen',post_id:urn,external_post_id:urn,platform:'linkedin',
 channel_kind:'linkedin_company',published_at:'2026-10-23T06:04:20Z'};
const observation={tenant_id:'bedrijfsgeheugen',metric_date:'2026-10-23',
 source_key:'linkedin_company_post:'+urn,quality:'PROVIDER_OBSERVED_UNLINKED',
 source_observed_at:'2026-10-24T13:18:19Z',metrics:{post_id:urn,share_impression_count:5,
 share_like_count:0,share_comment_count:0,share_clicks_count:1,share_video_views:0},
 evidence:{source:'windsor.ai',provider:'linkedin',connector:'linkedin_organic',scope:'post-snapshot',
  account_id:account,provider_post_urn:urn}};
const call=(o=[observation],p=[proof],s=[post])=>buildVerifiedCompanyMetricSnapshots({observations:o,publicationProofs:p,ownedPosts:s,now});
test('matches an independently proven company author to exact provider account and post URN; no invented leads',()=>{
 const [x]=call();assert.equal(x.tenant_id,'bedrijfsgeheugen');assert.equal(x.post_id,urn);
 assert.equal(x.metrics.impressions,5);assert.equal(x.metrics.clicks,1);
 assert.equal(x.metrics.comments,0);assert.equal(x.data_quality,'PROVIDER_OBSERVED_LINKED');
 assert.equal(Object.hasOwn(x.metrics,'orders'),false);assert.equal(Object.hasOwn(x.metrics,'customers'),false);
});
test('wrong organization, mismatched URN, personal account, no live proof and legacy scope fail closed',()=>{
 const cases=[
   [observation,{...proof,evidence:{...proof.evidence,author_urn:'urn:li:organization:999999'}},post],
   [observation,{...proof,status:'PUBLISHED'},post],
   [observation,{...proof,evidence:{...proof.evidence,provider_truth_verified:false}},post],
   [{...observation,evidence:{...observation.evidence,account_id:'99999'}},proof,post],
   [{...observation,source_key:'linkedin_company_post:another'},proof,post],
   [observation,proof,{...post,channel_kind:'linkedin_personal'}],
   [{...observation,quality:'OBSERVED_LEGACY'},proof,post]
 ];
 for(const [o,p,s] of cases)assert.deepEqual(call([o],[p],[s]),[]);
});
test('same exact post and provider-day never produces duplicate metric snapshots',()=>{
 const older={...observation,source_observed_at:'2026-10-24T12:18:19Z'};
 const x=call([older,observation,observation]);assert.equal(x.length,1);
 assert.equal(x[0].observed_at,'2026-10-24T13:18:19.000Z');
 assert.equal(x[0].source_event_id,x[0].snapshot_id);
});
test('unobserved impression denominator stays unknown and cannot be silently upgraded',()=>{
 const data={...observation,metrics:{...observation.metrics,share_impression_count:null}};
 assert.deepEqual(call([data]),[]);
});
test('real linked company impressions may be used for a bounded hypothesis, but sparse sample cannot promote winner',()=>{
 const a=call()[0],b={...a,post_id:'second',observed_at:a.observed_at,
   metrics:{...a.metrics,impressions:220,comments:0,likes:0}};
 const decision=selectMeasuredNextPostTest({posts:[post,{...post,post_id:'second',external_post_id:'urn:li:share:7518915119540576256'}],
 snapshots:[a,b],now});
 assert.equal(decision.state,'WAIT_FOR_COMPARABLE_PROVIDER_METRICS');
 assert.equal(decision.proposed_test,null);
});

const imageUrn='urn:li:image:Checklist123';
const verifiedText={...proof,published_at:post.published_at,evidence:{...proof.evidence,
 provider_post_id:urn,transport_contract:'linkedin-composio-direct-v2',
 linkedin_readback:{...proof.evidence.linkedin_readback,commentary:'Een behulpzame tekst.',lifecycleState:'PUBLISHED'}
}};
const verifiedImage={...verifiedText,evidence:{...verifiedText.evidence,
 transport_contract:'linkedin-composio-single-image-v1',linkedin_expected_image_urn:imageUrn,
 linkedin_attachment_readback:{format:'IMAGE',asset_urns:[imageUrn]}
}};

test('company metrics carry only the format proven by the canonical publication and preserve clicks as LinkedIn metrics',()=>{
 const [textSnapshot]=call([observation],[verifiedText]);
 const [imageSnapshot]=call([observation],[verifiedImage]);
 assert.equal(textSnapshot.metrics.linkedin_publication_format,'tekstpost');
 assert.equal(imageSnapshot.metrics.linkedin_publication_format,'afbeelding');
 assert.equal(imageSnapshot.metrics.linkedin_image_urn,imageUrn);
 assert.equal(imageSnapshot.metrics.post_age_hours,31.2);
 assert.equal(imageSnapshot.metrics.linkedin_click_scope,'LINKEDIN_PROVIDER_POST_CLICKS');
 assert.equal(imageSnapshot.metrics.attributed_website_visits,undefined);
 assert.equal(imageSnapshot.source_event_id,textSnapshot.source_event_id);
 const mismatch={...verifiedImage,evidence:{...verifiedImage.evidence,
  linkedin_attachment_readback:{format:'IMAGE',asset_urns:['urn:li:image:Other']}
 }};
 const [unknown]=call([observation],[mismatch]);
 assert.equal(unknown.metrics.linkedin_publication_format,undefined);
 assert.equal(unknown.metrics.impressions,5);
});

test('the existing publication receipt can add proved format to the same observation without changing its metrics',()=>{
 const [snapshot]=call([observation],[verifiedImage]);
 const current=identifyOriginalPublicationHandoff(verifiedImage,[post],[snapshot],now.toISOString()).patch;
 const receipt=current.metrics.original_provider_metric_handoff;
 assert.equal(receipt.linkedin_publication_format,'afbeelding');
 const old={...receipt,linkedin_publication_format:undefined,linkedin_image_urn:undefined,
  linkedin_format_evidence:undefined,observed_metrics:{...receipt.observed_metrics,impressions:4}};
 const existing={...verifiedImage,measured_at:current.measured_at,metrics:{other_field:'preserved',original_provider_metric_handoff:old}};
 const result=identifyOriginalPublicationHandoff(existing,[post],[snapshot],now.toISOString());
 assert.equal(result.patch.metrics.original_provider_metric_handoff.observed_metrics.impressions,4);
 assert.equal(result.patch.metrics.original_provider_metric_handoff.linkedin_image_urn,imageUrn);
 assert.equal(result.patch.metrics.other_field,'preserved');
 assert.equal(result.patch.learned_at,null);
 assert.equal(identifyOriginalPublicationHandoff({...existing,metrics:result.patch.metrics},[post],[snapshot],now.toISOString()).reason,'ALREADY_RECONCILED');
 const unverified={...existing,evidence:proof.evidence};
 assert.equal(identifyOriginalPublicationHandoff(unverified,[post],[snapshot],now.toISOString()).reason,'ALREADY_RECONCILED');
});

test('company attribution uses the exact original post and Amsterdam day campaign',async()=>{
 const publicationDate='2026-10-23';
 const key='li-company-20261023';
 const campaign='powerhouse-2026-10-23-linkedin-company';
 const url='https://www.bedrijfsgeheugen.nl/g/'+key;
 const candidateFor=(link,override={})=>companyCampaignCandidate({...verifiedText,publication_date:publicationDate,evidence:{
  ...verifiedText.evidence,measurable_link_verified:true,measurable_link:url,campaign_key:campaign,...override,
  linkedin_readback:{...verifiedText.evidence.linkedin_readback,commentary:'Kijk hier.\n'+link}
 }},now);
 const direct=candidateFor(url);
 assert.equal(direct.campaign,campaign);
 assert.equal(direct.placeholder,'publication:2026-10-23:linkedin_company');
 assert.equal(candidateFor(url,{campaign_key:'powerhouse-2026-10-22-linkedin-company'}),null);
 assert.equal(candidateFor(url,{provider_truth_verified:false}),null);
 assert.equal(candidateFor(url+'\nhttps://lnkd.in/Other'),null);
 const registry={key,campaign_key:campaign,status:'active'};
 assert.equal(await confirmedCompanyCampaign(direct,registry,()=>assert.fail('direct links need no HTTP request')),true);
 assert.equal(await confirmedCompanyCampaign(direct,{...registry,campaign_key:'other'}),false);
  assert.equal(await confirmedCompanyCampaign(direct,{...registry,expires_at:'2000-01-01T00:00:00Z'}),false);
 const shortened=candidateFor('https://lnkd.in/Example');
 const reply=location=>async(target,options)=>{
  assert.equal(target,'https://lnkd.in/Example');
  assert.equal(options.redirect,'manual');
  return new Response(null,{status:302,headers:{location}});
 };
 assert.equal(await confirmedCompanyCampaign(shortened,registry,reply(url)),true);
 assert.equal(await confirmedCompanyCampaign(shortened,registry,reply(url.replace('20261023','20261022'))),false);
 assert.equal(await confirmedCompanyCampaign(shortened,registry,reply('https://unrelated.example/g/'+key)),false);
 assert.equal(await confirmedCompanyCampaign(shortened,registry,async()=>new Response(null,{status:200})),false);
  const outbound=destination=>'<a class="artdeco-button" data-tracking-control-name="external_url_click" data-tracking-will-navigate href="'+destination+'">Continue</a>';
  const warning=(anchors)=>async (target,options)=>{
    assert.equal(target,shortened.link);
    assert.equal(options.redirect,'manual');
    return new Response('<title>LinkedIn</title>'+anchors,{headers:{'content-type':'text/html; charset=utf-8'}});
  };
  assert.equal(await confirmedCompanyCampaign(shortened,registry,warning(outbound(url))),true);
  assert.equal(await confirmedCompanyCampaign(shortened,registry,warning('<a href="'+url+'">Unrelated</a>')),false);
  assert.equal(await confirmedCompanyCampaign(shortened,registry,warning(outbound(url)+' '+outbound(url))),false);
  assert.equal(await confirmedCompanyCampaign(shortened,registry,warning(outbound(url.replace('20261023','20261022')))),false);
});
