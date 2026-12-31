import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {agentPassportMarkup,projectAgentPassports,AGENT_DISPLAY} from '../portal-v2/modules/agent-passports.js';
import {projectCustomerActivity} from '../portal-v2/modules/customer-agent-activity.js';
const now=Date.parse('2026-12-30T22:30:00Z');
const event={actor:'cfo',time:'2026-12-30T22:15:00Z',title:'Mogelijke kostenbesparing ontdekt',source:'Financiële administratie',verified:true};
test('all thirteen descriptions form one shared catalog but do not imply tenant activation',()=>{
 const markup=agentPassportMarkup([],{audience:'customer',now});
 assert.equal(Object.keys(AGENT_DISPLAY).length,13);
 for(const name of ['Mijn AI-medewerkers','Financieel adviseur','Commercieel adviseur','Procesverbeteraar','Beveiligingsbewaker','Innovatieadviseur'])assert.ok(markup.includes(name),name);
 assert.equal(projectAgentPassports([],{audience:'customer',now}).length,0);
 assert.match(markup,/Geen activiteit vastgesteld voor jouw bedrijf/);
 assert.doesNotMatch(markup,/Historisch herstelbewijs| objecten gerepareerd/);
});
test('passport separates task, sources, current activity, results, learning and authority',()=>{
 const markup=agentPassportMarkup([event],{audience:'customer',now});
 for(const word of ['Taken','Bronnen','Activiteiten','Resultaten','Rechten','Kosten','Gerealiseerde bedrijfswaarde','Pauzeren of bijsturen'])assert.ok(markup.includes(word),word);
 assert.match(markup,/Mogelijke kostenbesparing ontdekt/);
 assert.match(markup,/Financiële administratie/);
 assert.match(markup,/Uitvoering bevestigd in de bron/);
 assert.match(markup,/Niet vastgesteld/);
 assert.doesNotMatch(markup,/€\s*[0-9]|<button[^>]*>\s*Pauzeren/);
 assert.equal(projectAgentPassports([event],{audience:'customer',now})[0].valueProof,false);
});
test('tenant event presentation never imports arbitrary data or future proof',()=>{
 const event2={...event,title:'<script>alert(1)</script>',source:'<img onerror=alert(1)>',time:'2027-01-02T10:00:00Z'};
 const rows=projectAgentPassports([event,event2,{...event,actor:'admin-only'}],{audience:'customer',now});
 assert.equal(rows.length,1);assert.equal(rows[0].verifiedActivity,1);
 const markup=agentPassportMarkup([event,event2,{...event,actor:'admin-only',title:'private operator record'}],{audience:'customer',now});
 for(const token of ['<script','<img onerror','private operator record','admin-only'])assert.equal(markup.toLowerCase().includes(token),false,token);
 const activeUnsafe={...event,title:'<ScRiPt>alert(1)</ScRiPt>',source:'<ImG onerror=alert(1)>'};
 const escaped=agentPassportMarkup([activeUnsafe],{audience:'customer',now});
 for(const token of ['<script','<img onerror'])assert.equal(escaped.toLowerCase().includes(token),false,token);
 assert.ok(escaped.includes('&lt;ScRiPt&gt;alert(1)&lt;/ScRiPt&gt;'));
 assert.ok(escaped.includes('&lt;ImG onerror=alert(1)&gt;'));
 assert.doesNotMatch(agentPassportMarkup([event],{audience:'customer',now,stale:true}),/Uitvoering bevestigd in de bron/);
});
test('customer activity remains derived from authenticated existing projection, not a second store',()=>{
 const x=projectCustomerActivity({records:[{actor:'cfo',title:'Factuuranalyse',source:'Financiële administratie',observedAt:event.time,verified:true,executed:true,status:'verified',secret:'NEVER_RENDER'}]},now);
 assert.equal(x.events.length,1);assert.equal(x.events[0].verified,true);
 assert.doesNotMatch(agentPassportMarkup(x.events,{audience:'customer',now}),/NEVER_RENDER/);
 const module=readFileSync('portal-v2/modules/customer-agent-activity.js','utf8');
 assert.match(module,/fetchImpl\('\/api\/brain-operating-loop'/);assert.match(module,/mode!=='authenticated'/);
 assert.match(module,/agentPassportMarkup\(last\.events/);assert.doesNotMatch(module,/api\/powerhouse-observability/);
});
test('existing route and build-owned product copy use customer language',()=>{
 const files=['portal-v2/page-registry.js','portal-v2/page-shell.js'];for(const f of files)assert.match(readFileSync(f,'utf8'),/agentstatus:[^\n]*Mijn AI-medewerkers/);
 const finalizer=readFileSync('tools/site-shell/finalize-website-coherence-v1.mjs','utf8');
 const nl=finalizer.match(/const productTruth=`([\s\S]*?)`;/)[1],en=finalizer.match(/const productTruthEn=`([\s\S]*?)`;/)[1];
 for(const block of [nl,en])assert.doesNotMatch(block,/Powerhouse|ONE BRAIN|Heartbeat|\bMCP\b/i);
 assert.match(nl,/Mijn AI-medewerkers/);assert.match(nl,/Geen gegarandeerde|niet automatisch/);
 assert.match(en,/AI employees/);assert.match(nl,/Voorbeeld/);assert.match(en,/Example/);
});

test('original website finalizer generates Dutch and English product sections from the same existing catalog, idempotently',()=>{
 const base=mkdtempSync(join(tmpdir(),'bg-ai-employee-copy-'));
 try{mkdirSync(join(base,'en'));const fixture='<!doctype html><html><head><title>Product</title></head><body><main><section><h1>Product</h1></section></main></body></html>';
 for(const path of ['product.html','en/product.html'])writeFileSync(join(base,path),fixture);
 const generate=()=>execFileSync(process.execPath,[resolve('tools/site-shell/finalize-website-coherence-v1.mjs')],{cwd:base});generate();
 const first=['product.html','en/product.html'].map(path=>readFileSync(join(base,path),'utf8'));
 for(const html of first){assert.equal((html.match(/data-bg-product-truth-v1/g)||[]).length,1);assert.doesNotMatch(html,/Powerhouse|ONE BRAIN|Heartbeat|\bMCP\b/i);assert.match(html,/<h1>Product<\/h1>/);}
 for(const role of ['cfo','sales','operations','security','innovation']){assert.ok(first[0].includes(AGENT_DISPLAY[role][0]));assert.ok(first[1].includes(AGENT_DISPLAY[role][4]));}
 generate();assert.deepEqual(['product.html','en/product.html'].map(path=>readFileSync(join(base,path),'utf8')),first);
 }finally{rmSync(base,{recursive:true,force:true});}
});
