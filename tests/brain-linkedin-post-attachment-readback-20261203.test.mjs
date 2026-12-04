import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readLinkedInPostAttachments } from '../supabase/functions/_shared/linkedin-post-attachment-readback.mjs';
import { selectLinkedInEditorialStrategy, verifiedLinkedInEditorialHistory } from '../supabase/functions/_shared/linkedin-editorial-strategy.mjs';
import { LINKEDIN_IMAGE_TRANSPORT } from '../supabase/functions/_shared/linkedin-single-image-transport.mjs';

const image = 'urn:li:image:A123';
const secondImage = 'urn:li:image:B456';
const response = content => ({lifecycleState:'PUBLISHED',content});

test('record exact image references from single and multiple image readback', () => {
  assert.deepEqual(readLinkedInPostAttachments(response({media:{id:image}})),{format:'IMAGE',asset_urns:[image]});
  assert.deepEqual(readLinkedInPostAttachments(response({multiImage:{images:[{id:image},{id:secondImage}]}})),{format:'MULTI_IMAGE',asset_urns:[image,secondImage]});
  assert.deepEqual(readLinkedInPostAttachments(response({media:{id:'urn:li:document:A123'}})),{format:'DOCUMENT',asset_urns:['urn:li:document:A123']});
});

test('unpublished, unrecognized, duplicate and incomplete media never get image proof', () => {
  const unknown = {format:'UNKNOWN',asset_urns:[]};
  for (const payload of [response({}), response({media:{id:'unexpected'}}), response({multiImage:{images:[{id:image},{id:image}]}}), {lifecycleState:'DRAFT',content:{media:{id:image}}}]) {
    assert.deepEqual(readLinkedInPostAttachments(payload),unknown);
  }
  assert.deepEqual(readLinkedInPostAttachments(response(undefined)),{format:'TEXT',asset_urns:[]});
});

test('an image receipt cannot add a post to the earlier commentary-only format history', () => {
  const channel = 'linkedin_company', id = 'urn:li:share:12', author = 'urn:li:organization:18234216', published = '2026-12-01T10:00:00Z';
  const posts = [{tenant_id:'bedrijfsgeheugen',platform:'linkedin',channel_kind:channel,external_post_id:id,published_at:published}];
  const evidence = {transport_contract:'linkedin-composio-direct-v2',provider_truth_verified:true,provider_post_id:id,author_urn:author,linkedin_readback:{id,author,commentary:'Kopij.',lifecycleState:'PUBLISHED'}};
  const proof = {tenant_id:'canonical',channel,external_id:id,live_proven_at:published,evidence};
  const result = () => verifiedLinkedInEditorialHistory({channel,posts,obligations:[proof],at:'2026-12-03T10:00:00Z'})[0]?.format;
  assert.equal(result(),'tekstpost');
  evidence.linkedin_attachment_readback = readLinkedInPostAttachments(response({media:{id:image}}));
  assert.equal(result(),null);
});

test('both channels record attachment metadata on initial exact post readback and reconciliation', () => {
  const source = readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
  assert.equal(source.match(/linkedin_attachment_readback:readLinkedInPostAttachments\(rb\)/g)?.length,4);
});

test('only an exact image readback counts as an image for each original channel', () => {
  const id = 'urn:li:share:21', published = '2026-12-03T08:00:00Z';
  const accounts = [
    {channel:'linkedin_company', tenant:'bedrijfsgeheugen', author:'urn:li:organization:18234216'},
    {channel:'linkedin_personal', tenant:'canonical', author:'urn:li:person:Member123'}
  ];
  for (const {channel,tenant,author} of accounts) {
    const posts = [{tenant_id:tenant,platform:'linkedin',channel_kind:channel,external_post_id:id,published_at:published}];
    const evidence = {
      transport_contract:LINKEDIN_IMAGE_TRANSPORT,provider_truth_verified:true,provider_post_id:id,author_urn:author,
      linkedin_expected_image_urn:image,linkedin_attachment_readback:{format:'IMAGE',asset_urns:[image]},
      linkedin_readback:{id,author,commentary:'Kopij.',lifecycleState:'PUBLISHED'}
    };
    const proof = {tenant_id:'canonical',channel,external_id:id,live_proven_at:published,evidence};
    const result = overrides => verifiedLinkedInEditorialHistory({
      channel,posts,obligations:[{...proof,evidence:{...evidence,...overrides}}],at:'2026-12-04T10:00:00Z'
    })[0]?.format;

    assert.equal(result(),'afbeelding');
    assert.equal(result({linkedin_readback:{...evidence.linkedin_readback,content:{media:{id:image}}}}),'afbeelding');
    assert.equal(result({provider_truth_verified:false}),null);
    assert.equal(result({linkedin_expected_image_urn:secondImage}),null);
    assert.equal(result({linkedin_attachment_readback:{format:'IMAGE',asset_urns:[image,secondImage]}}),null);
    assert.equal(result({linkedin_attachment_readback:{format:'DOCUMENT',asset_urns:['urn:li:document:A123']}}),null);
    assert.equal(result({linkedin_readback:{...evidence.linkedin_readback,content:null}}),null);
    assert.equal(result({linkedin_readback:{...evidence.linkedin_readback,author:'urn:li:person:Unrelated'}}),null);
    const unrelatedAuthor = 'urn:li:organization:999';
    assert.equal(result({author_urn:unrelatedAuthor,linkedin_readback:{...evidence.linkedin_readback,author:unrelatedAuthor}}),null);
    assert.equal(selectLinkedInEditorialStrategy({
      channel,eligibleFormats:['tekstpost','afbeelding'],recentFormats:[result()]
    }).format,'tekstpost');
  }
});
