import test from 'node:test';
import assert from 'node:assert/strict';
import {
  verifiedLinkedInEditorialHistory,
  linkedInCompanyMeasurementFormat,
  prepareOriginalLinkedInEditorialDecision,
} from '../supabase/functions/_shared/linkedin-editorial-strategy.mjs';

const at='2026-12-07T14:00:00Z';
const published='2026-12-06T09:00:00Z';
const documentUrn='urn:li:document:VerifiedDocument123';
const otherDocument='urn:li:document:DifferentDocument456';
const cases=[
  {channel:'linkedin_company',tenant:'bedrijfsgeheugen',author:'urn:li:organization:18234216'},
  {channel:'linkedin_personal',tenant:'canonical',author:'urn:li:person:Member123'},
];
function fixture({channel,tenant,author}) {
  const id='urn:li:share:7500000000000000001';
  const evidence={
    transport_contract:'linkedin-composio-document-v1',
    provider_truth_verified:true,provider_post_id:id,author_urn:author,
    linkedin_expected_document_urn:documentUrn,
    linkedin_document_editorial_format:'carrousel',
    linkedin_attachment_readback:{format:'DOCUMENT',asset_urns:[documentUrn]},
    linkedin_readback:{id,author,commentary:'Goedgekeurde brongebonden kopij.',lifecycleState:'PUBLISHED'},
  };
  return {
    channel,
    posts:[{tenant_id:tenant,platform:'linkedin',channel_kind:channel,external_post_id:id,published_at:published,format:'carousel'}],
    proof:{tenant_id:'canonical',channel,status:'LIVE_PROVEN',external_id:id,live_proven_at:published,evidence},
  };
}
function history(item,overrides={}) {
  return verifiedLinkedInEditorialHistory({
    channel:item.channel,posts:item.posts,at,
    obligations:[{...item.proof,evidence:{...item.proof.evidence,...overrides}}],
  });
}

test('a PDF carousel enters each original channel history only through exact document publication proof',()=>{
  for(const account of cases){
    const item=fixture(account);
    assert.equal(history(item)[0]?.format,'carrousel');
    const full={...item.proof.evidence.linkedin_readback,content:{media:{id:documentUrn,title:'Goedgekeurde carrousel'}}};
    assert.equal(history(item,{linkedin_readback:full})[0]?.format,'carrousel');
    const decision=prepareOriginalLinkedInEditorialDecision({
      channel:item.channel,runDate:'2026-12-07',at,posts:item.posts,obligations:[item.proof],
      source:{verified:true,channel:item.channel,sourceId:'verified-source-1',sourceRevision:'source-revision-1',
        eligiblePillars:[account.channel==='linkedin_company'?'educatie':'opinie'],
        eligibleFormats:['tekstpost','carrousel']},
      experimentOwner:'NO_NEW_EXPERIMENT',
    });
    assert.equal(decision.selection.format,'tekstpost','the same channel should rotate away from its verified latest carousel');
    assert.equal(decision.authorizesPublication,false);
    assert.equal(decision.learningApplied,false);
  }
});

test('labels, incomplete media and contradictory provider content cannot manufacture a carousel',()=>{
  for(const account of cases){
    const item=fixture(account);
    const original=item.proof.evidence;
    const rejected=[
      {provider_truth_verified:false},
      {provider_post_id:'urn:li:share:999'},
      {linkedin_expected_document_urn:undefined},
      {linkedin_expected_document_urn:otherDocument},
      {linkedin_document_editorial_format:undefined},
      {linkedin_document_editorial_format:'video'},
      {linkedin_attachment_readback:undefined},
      {linkedin_attachment_readback:{format:'TEXT',asset_urns:[]}},
      {linkedin_attachment_readback:{format:'IMAGE',asset_urns:['urn:li:image:Image123']}},
      {linkedin_attachment_readback:{format:'DOCUMENT',asset_urns:[documentUrn,otherDocument]}},
      {linkedin_readback:{...original.linkedin_readback,content:null}},
      {linkedin_readback:{...original.linkedin_readback,content:{media:{id:otherDocument}}}},
      {linkedin_readback:{...original.linkedin_readback,lifecycleState:'DRAFT'}},
      {linkedin_readback:{...original.linkedin_readback,author:'urn:li:person:Unrelated'}},
      {author_urn:'urn:li:organization:999',linkedin_readback:{...original.linkedin_readback,author:'urn:li:organization:999'}},
    ];
    for(const override of rejected)assert.equal(history(item,override)[0]?.format,null,JSON.stringify(override));
    assert.deepEqual(verifiedLinkedInEditorialHistory({channel:item.channel,posts:item.posts,at,obligations:[]}),[]);
  }
});

test('a legacy carousel label with verified commentary-only transport remains a text observation',()=>{
  const item=fixture(cases[0]);
  item.proof.evidence={
    transport_contract:'linkedin-composio-direct-v2',provider_truth_verified:true,
    provider_post_id:item.proof.external_id,author_urn:cases[0].author,
    linkedin_readback:{id:item.proof.external_id,author:cases[0].author,commentary:'De werkelijke tekst.',lifecycleState:'PUBLISHED'},
    linkedin_attachment_readback:{format:'TEXT',asset_urns:[]},
  };
  assert.equal(history(item)[0]?.format,'tekstpost');
  assert.deepEqual(linkedInCompanyMeasurementFormat(item.proof),{
    linkedin_publication_format:'tekstpost',
    linkedin_format_evidence:'CANONICAL_LINKEDIN_POST_READBACK',
  });
});

test('company measurements bind the actual verified document and never promote missing proof or personal observations',()=>{
  const item=fixture(cases[0]);
  assert.deepEqual(linkedInCompanyMeasurementFormat(item.proof),{
    linkedin_publication_format:'carrousel',
    linkedin_format_evidence:'CANONICAL_LINKEDIN_POST_READBACK',
    linkedin_document_urn:documentUrn,
  });
  for(const bad of [
    {...item.proof,status:'BLOCKED'},
    {...item.proof,live_proven_at:null},
    {...item.proof,tenant_id:'another-tenant'},
    {...item.proof,evidence:{...item.proof.evidence,provider_truth_verified:false}},
    {...item.proof,evidence:{...item.proof.evidence,linkedin_attachment_readback:{format:'TEXT',asset_urns:[]}}},
    fixture(cases[1]).proof,
  ])assert.deepEqual(linkedInCompanyMeasurementFormat(bad),{});
});
