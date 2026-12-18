import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {adviseExternalSignalChannels,externalSignalRecommendationRows} from '../supabase/functions/powerhouse-seo-opportunity-resolver/external-signal-opportunities.mjs';
import {classifyCurrentSource} from '../supabase/functions/_shared/content-source-freshness.mjs';
const asOf='2026-12-18T08:00:00Z';
const sig=(o={})=>({url:'https://example.nl/a',onderwerp:'AFAS',titel:'Standaardkoppeling AFAS en Nedap Ons',vertrouwen:0.67,gepubliceerd_op:'2026-12-10T00:00:00Z',opgehaald_op:'2026-12-17T00:00:00Z',toegestaan:true,...o});
const kw=(zoekwoord,zoekvolume=50,cpc=3)=>({zoekwoord,zoekvolume,cpc,opgehaald_op:'2026-12-17T00:00:00Z'});
test('unowned demand with dated source advises a blog',()=>{
  const [a]=adviseExternalSignalChannels({signals:[sig()],keywords:[kw('afas nedap ons koppeling')],asOf});
  assert.equal(a.channel,'blog');
});
test('owned or covered demand never creates a blog',()=>{
  const owners=[{primary_keyword:'afas nedap ons koppeling'}];
  assert.equal(adviseExternalSignalChannels({signals:[sig()],keywords:[kw('afas nedap ons koppeling')],owners,asOf})[0].channel,'website');
  assert.equal(adviseExternalSignalChannels({signals:[sig()],keywords:[kw('afas nedap ons koppeling')],blogSlugs:['afas-nedap-ons-koppeling'],asOf})[0].channel,'linkedin_company');
});
test('signal without search demand advises a post',()=>{
  assert.equal(adviseExternalSignalChannels({signals:[sig()],keywords:[],asOf})[0].channel,'linkedin_company');
});
test('irrelevant, undated, stale, untrusted or blocked signals are ignored',()=>{
  for(const o of [{onderwerp:'Geopolitiek',titel:'ASML chips'},{gepubliceerd_op:null},{gepubliceerd_op:'2026-09-01T00:00:00Z'},{vertrouwen:0.3},{toegestaan:false},{url:'http://x.nl'}])
    assert.equal(adviseExternalSignalChannels({signals:[sig(o)],keywords:[],asOf}).length,0,JSON.stringify(o));
});
test('recommendation rows pass the orchestrator source freshness gate and cap at one',()=>{
  const adv=adviseExternalSignalChannels({signals:[sig(),sig({url:'https://example.nl/b',titel:'Twinfield koppeling nieuws'})],keywords:[],asOf});
  const rows=externalSignalRecommendationRows(adv,{runDate:'2026-12-18'});
  assert.equal(rows.length,1);
  assert.equal(rows[0].status,'suggested');
  assert.equal(rows[0].evidence.no_auto_publish,true);
  assert.equal(classifyCurrentSource(rows[0],{now:new Date(asOf)}).ok,true);
});
test('resolver wires the advice into the existing recommendation table and observation',()=>{
  const src=readFileSync('supabase/functions/powerhouse-seo-opportunity-resolver/index.ts','utf8');
  assert.match(src,/adviseExternalSignalChannels\(/);
  assert.match(src,/external_signal_advice/);
  assert.match(src,/ignoreDuplicates:true/);
});
