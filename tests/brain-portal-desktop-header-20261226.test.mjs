import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const load=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');

test('from tablet width the greeting and the tools each get the full header width',async()=>{
 const css=await load('portal-v2/rituals-belevenis.css');
 const block=css.slice(css.lastIndexOf('@media(min-width:761px){'));
 assert.match(block,/\.topbar\{display:grid!important;grid-template-columns:minmax\(0,1fr\)!important/);
 assert.match(block,/\.topbar>\.topactions\{[^}]*flex-flow:row wrap!important/);
 assert.match(block,/\.actionrow>\.smallbtn\{flex:0 0 auto!important/);
 const index=await load('portal-v2/index.html');
 const sheets=[...index.matchAll(/<link rel="stylesheet" href="\.\/([\w-]+\.css)/g)].map(m=>m[1]);
 assert.equal(sheets.at(-1),'rituals-belevenis.css','the header rules must load last');
});

test('menu headings are readable on the dark sidebar',async()=>{
 const css=await load('portal-v2/rituals-belevenis.css');
 const alpha=Number(css.match(/portal-single-nav-group>summary\{color:rgba\(255,255,255,(\.\d+)\)/)?.[1]);
 assert.ok(alpha>=.7);
});

test('the demo shell adds no second sentence behind the introduction',async()=>{
 assert.doesNotMatch(await load('portal-v2/demoai-shell.css'),/\.welcome p:after/);
});

test('the mobile readback retries only a broken connection, never an HTTP answer',async()=>{
 const spec=await load('tests/integration/portal-v2-mobile-shell.spec.js');
 assert.match(spec,/if \(!\/net::ERR_[^\n]+\) throw error;/);
 assert.equal((spec.match(/return open\(\);/g)||[]).length,1);
 assert.match(spec,/expect\(response\.status\(\)\)\.toBeLessThan\(400\)/);
});
