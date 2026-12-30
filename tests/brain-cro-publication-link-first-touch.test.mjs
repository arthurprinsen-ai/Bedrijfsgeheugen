import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { injectGrowthMeasurement } from '../tools/seo-order-engine/measurement.mjs';
import { normalizeGrowthEventForDataHub } from '../tools/seo-growth/datahub-contract.mjs';
const origin='https://www.bedrijfsgeheugen.nl';
const key='li-company-20261229';
const query='?utm_source=linkedin&utm_medium=organic_social&utm_campaign=powerhouse-2026-12-29-linkedin-company&utm_content='+key;
function simulate({path='/frisse-blik',search=query,consent=true,map=new Map(),gpc=false,dnt=false}={}){
 const script=injectGrowthMeasurement('<html><body><main></main></body></html>',{canonical:origin+path}).match(/<script id="bg-growth-measurement">([\s\S]*?)<\/script>/)[1];
 const sent=[],listeners={},windowListeners={};let n=0;
 const location=new URL(origin+path+search);
 const sessionStorage={getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 vm.runInNewContext(script,{window:{location,addEventListener:(k,v)=>windowListeners[k]=v},location,document:{referrer:'',body:{getAttribute:()=>''},querySelector:()=>null,addEventListener:(k,v)=>listeners[k]=v},navigator:{webdriver:false,sendBeacon:()=>false,globalPrivacyControl:gpc,doNotTrack:dnt?'1':'0'},sessionStorage,localStorage:{getItem:k=>k==='bg_consent'&&consent?'granted':null},URL,URLSearchParams,Blob,crypto:{randomUUID:()=>`00000000-0000-4000-8000-${String(++n).padStart(12,'0')}`},fetch:(_url,opts)=>{sent.push(JSON.parse(opts.body));return Promise.resolve({ok:true});},setTimeout:()=>{}});
 const anchor={href:origin+'/zelfscan',getAttribute:k=>k==='data-bg-conversion'?'zelfscan':null,closest:()=>({}),hasAttribute:()=>false};
 listeners.click({target:{closest:s=>s==='a'?anchor:null}});
 return {sent,map,windowListeners};
}
const page=(v)=>v.sent.find(e=>e.event_type==='page_view');
const click=(v)=>v.sent.find(e=>e.event_type==='primary_cta_click');
test('exact first-touch company redirect retains a bounded candidate, separate from channel category and session root',()=>{
 const v=simulate();const e=page(v);
 assert.equal(e.campaign,'linkedin_company'); assert.equal(e.source,'linkedin');
 assert.equal(e.publication_link_key,key);assert.equal(e.publication_landing,origin+'/frisse-blik');
 assert.equal(click(v).publication_link_key,key);assert.equal(click(v).attribution_root,e.attribution_root);
});
test('navigation retains the original company landing, not a later URL injection',()=>{
 const v=simulate();const next=simulate({path:'/prijzen',search:query.replaceAll('20261229','20261228').replaceAll('2026-12-29','2026-12-28'),map:v.map});
 assert.equal(page(next).publication_link_key,key);assert.equal(page(next).publication_landing,origin+'/frisse-blik');
 assert.equal(page(next).attribution_root,page(v).attribution_root);
});
test('no analytics consent does not emit publication candidate or store the candidate value',()=>{
 const v=simulate({consent:false});assert.equal(page(v).publication_link_key,undefined);assert.equal(page(v).publication_landing,undefined);assert.ok(!Array.from(v.map.values()).some(x=>String(x).includes(key)));
});
for(const [name,search] of [['raw value',query.replace(key,'private%40example.invalid')],['wrong source',query.replace('utm_source=linkedin','utm_source=email')],['mismatched date',query.replace('2026-12-29','2026-12-28')],['duplicate parameter',query+'&utm_content='+key],['unrelated destination',query]]){
 test(`reject ${name}`,()=>{const v=simulate({search,path:name==='unrelated destination'?'/prijzen':'/frisse-blik'});assert.equal(page(v).publication_link_key,undefined);});
}
const event={event_id:'fixture',event_type:'page_view',canonical:origin+'/frisse-blik',occurred_at:'2026-12-29T17:00:00Z',source:'linkedin',medium:'social',campaign:'linkedin_company',attribution_root_key:'fixture-tab',publication_link_key:key,publication_landing:origin+'/frisse-blik'};
test('ingestion queue preserves only bounded candidate for authoritative validation, not verified persisted campaign payload',()=>{
 const e=normalizeGrowthEventForDataHub(event);assert.equal(e.publication_link_key,key);assert.equal(e.publication_landing,event.publication_landing);assert.equal(e.payload?.publication_campaign_id,undefined);assert.equal(e.campaign,'linkedin_company');assert.equal(e.attribution_root_key,'fixture-tab');
});
test('queue strips arbitrary identity and unattributed input',()=>{
 for(const p of [{publication_link_key:'secret@example.invalid'},{source:'website',medium:'unattributed'},{publication_landing:'https://other.example/frisse-blik'}]){const e=normalizeGrowthEventForDataHub({...event,...p});assert.equal(e.publication_link_key,undefined);assert.equal(e.publication_landing,undefined);}
});

test('later page with no query preserves first consented campaign category',()=>{const v=simulate();const other=simulate({path:'/prijzen',search:'',map:v.map});assert.equal(page(other).publication_link_key,key);assert.equal(page(other).campaign,'linkedin_company');});
test('stored candidate never leaks unrelated values from storage',()=>{
 const v=simulate();v.map.set('bg_publication_candidate_v1',JSON.stringify({publication_link_key:key,publication_landing:origin+'/frisse-blik',email:'private@example.invalid',source:'spoof'}));
 const other=simulate({path:'/prijzen',search:'',map:v.map});assert.equal(page(other).publication_link_key,key);assert.equal(page(other).email,undefined);assert.equal(page(other).source,'linkedin');
});

import { readFileSync } from 'node:fs';
function simulateStatic({consent=true}={}){
 const sent=[],listeners={},map=new Map();let n=0;
 const location=new URL(origin+'/frisse-blik'+query);
 const sessionStorage={getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 const document={referrer:'',hidden:false,addEventListener:(k,v)=>{(listeners[k]??=[]).push(v)},getElementById:()=>null,querySelector:()=>null};
 const crypto={randomUUID:()=>`00000000-0000-4000-8000-${String(++n).padStart(12,'0')}`};
 vm.runInNewContext(readFileSync('assets/meting.js','utf8'),{window:{location,crypto},location,document,navigator:{webdriver:false},sessionStorage,localStorage:{getItem:k=>k==='bg_consent'&&consent?'granted':null},URL,URLSearchParams,crypto,fetch:(url,opts)=>{if(url==='/api/growth-event')sent.push(JSON.parse(opts.body));return Promise.resolve({ok:true,json:async()=>({accepted:true})});},setTimeout:()=>{},setInterval:()=>{},addEventListener:()=>{}});
 const anchor={tagName:'A',href:origin+'/zelfscan',getAttribute:k=>k==='data-bg-conversion'?'zelfscan':k==='href'?'/zelfscan':null,closest:s=>s==='main'?{}:null,matches:()=>true};
 for(const fn of listeners.click)fn({target:{closest:s=>s.includes('a,button')?anchor:null}});
 return {sent,map};
}
test('static CTA producer forwards the same bounded company candidate on a non-generated page',()=>{const v=simulateStatic();assert.equal(click(v).publication_link_key,key);assert.equal(click(v).publication_landing,origin+'/frisse-blik');assert.equal(click(v).campaign,'linkedin_company');});
test('static producer with no consent sends no commercial event or candidate',()=>{const v=simulateStatic({consent:false});assert.equal(v.sent.length,0);assert.ok(!Array.from(v.map.values()).some(x=>String(x).includes(key)));});

test('an existing untagged first-touch tab cannot acquire a later campaign from a URL',()=>{const v=simulate({search:''});const later=simulate({search:query,map:v.map});assert.equal(page(later).publication_link_key,undefined);});
test('withdrawn consent clears prior candidate and prevents subsequent commercial event attribution',()=>{const v=simulate();const later=simulate({path:'/prijzen',search:'',map:v.map,consent:false});assert.equal(page(later).publication_link_key,undefined);assert.ok(!later.map.has('bg_publication_candidate_v1'));});

test('GPC or DNT suppresses the publication candidate even when analytics consent is saved',()=>{for(const opts of [{gpc:true},{dnt:true}]){const v=simulate(opts);assert.equal(page(v).publication_link_key,undefined);assert.ok(!v.map.has('bg_publication_candidate_v1'));}});

test('same-page withdrawal clears the saved candidate immediately',()=>{const v=simulate();assert.ok(v.map.has('bg_publication_candidate_v1'));assert.equal(typeof v.windowListeners['bg-pricing-withdraw'],'function');v.windowListeners['bg-pricing-withdraw']();assert.ok(!v.map.has('bg_publication_candidate_v1'));});
