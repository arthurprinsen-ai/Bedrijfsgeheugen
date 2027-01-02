import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parse} from 'parse5';
import {normalizeCustomerHtml,isPublicWebsitePath} from '../tools/site-shell/customer-language-html.mjs';
const hrefs=html=>{const out=[];const visit=n=>{for(const a of n.attrs||[]) if(['href','id','src','data-tab','data-bg-cms-key','action'].includes(a.name))out.push([a.name,a.value]);for(const c of n.childNodes||[])visit(c)};visit(parse(html));return out;};
test('source-located edits affect public text and metadata but preserve behavior and code byte-for-byte',()=>{
 const html='<!doctype html><html lang="nl"><head><title>Powerhouse prijzen</title><meta name="description" content="Powerhouse Intelligence"><meta property="og:url" content="https://example.test/Powerhouse"><script type="application/ld+json">{"@id":"https://example.test/Powerhouse","name":"Powerhouse Agents","description":"Powerhouse Connect"}</script></head><body><h1>Powerhouse SaaS</h1><a id="Powerhouse" href="/Powerhouse" data-bg-cms-key="Powerhouse" aria-label="Powerhouse Connect">Powerhouse Agents</a><script>const x="Powerhouse";</script><style>.Powerhouse{color:red}</style><code>Powerhouse</code><input value="Powerhouse" placeholder="Powerhouse Intelligence"/><button data-tab="Powerhouse" value="Powerhouse">Powerhouse</button></body></html>';
 const result=normalizeCustomerHtml(html,'nl','/prijzen');
 assert.match(result,/<title>Bedrijfsgeheugen abonnementen<\/title>/); assert.match(result,/content="Keuzekompas"/);assert.match(result,/aria-label="Systeemkoppelingen"/);assert.match(result,/>Slimme assistenten<\/a>/); assert.match(result,/"name":"Slimme assistenten"/);assert.match(result,/"@id":"https:\/\/example.test\/Powerhouse"/);
 assert.deepEqual(hrefs(result),hrefs(html));assert.ok(result.includes('<script>const x="Powerhouse";</script>'));assert.ok(result.includes('<style>.Powerhouse{color:red}</style>'));assert.ok(result.includes('<code>Powerhouse</code>'));assert.ok(result.includes('data-tab="Powerhouse" value="Powerhouse"'));  assert.ok(result.includes('value="Powerhouse" placeholder="Keuzekompas"'));assert.equal(normalizeCustomerHtml(result,'nl','/prijzen'),result);
});
test('existing prices and status use correct language while keeping exact trial routes',async()=>{
 for(const source of ['prijzen.html','systeemstatus.html','portaal-demo.html']){const html=await readFile(source,'utf8');const result=normalizeCustomerHtml(html,'nl','/'+source.replace('.html',''));assert.notEqual(result,html);assert.deepEqual(hrefs(result),hrefs(html));assert.equal(normalizeCustomerHtml(result,'nl','/'+source.replace('.html','')),result);}
 assert.equal(isPublicWebsitePath('cms.html'),false);assert.equal(isPublicWebsitePath('portal-v2/index.html'),false);assert.equal(isPublicWebsitePath('portal/index.html'),false);assert.equal(isPublicWebsitePath('en/prijzen.html'),true);assert.equal(isPublicWebsitePath('systeemstatus.html'),true);
});
