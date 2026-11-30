import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {serveHeavyMediaLocally} from '../tools/ci/serve-heavy-media-locally.mjs';

const FONT='https://www.bedrijfsgeheugen.nl/assets/rituals-belevenis.css';
async function routesFor(options){
  const routes=[];
  await serveHeavyMediaLocally({route:async(pattern,handler)=>routes.push({pattern,handler})},options);
  return routes;
}
// Playwright semantics: the last registered matching route wins.
const handlerFor=(routes,url)=>routes.findLast(r=>r.pattern.test(url))?.handler;
function fakeRoute(url,calls){
  return {request:()=>({url:()=>url,method:()=>'GET'}),
    fulfill:o=>calls.push(['fulfill',o]),continue:()=>calls.push(['network']),
    fetch:async()=>{calls.push(['fetch']);return {status:()=>200,headers:()=>({'content-encoding':'br','content-type':'text/css'}),body:async()=>Buffer.from('a{}')};}};
}

test('a local candidate gets production asset URLs from its own checkout',async()=>{
  const real='https://www.bedrijfsgeheugen.nl/assets/'+'rituals-belevenis.css?v=1';
  const calls=[];
  await handlerFor(await routesFor({pageUrl:'http://127.0.0.1:4173'}),real)(fakeRoute(real,calls));
  assert.equal(calls[0][0],'fulfill');
  assert.match(calls[0][1].path,/assets[\\/]rituals-belevenis\.css$/);
});

test('a local candidate does not download production fonts it could never use',async()=>{
  const font='https://www.bedrijfsgeheugen.nl/assets/fonts/fraunces-latin-wght-normal.woff2';
  const calls=[];
  const route={...fakeRoute(font,calls),abort:()=>calls.push(['abort'])};
  await handlerFor(await routesFor({pageUrl:'http://127.0.0.1:4173'}),font)(route);
  assert.deepEqual(calls,[['abort']]);
});

test('a production page keeps real asset loading unless reuse is asked for',async()=>{
  assert.equal(handlerFor(await routesFor({pageUrl:'https://www.bedrijfsgeheugen.nl'}),FONT),undefined);
});

test('reuse downloads each production asset once per process',async()=>{
  const calls=[];
  const handler=handlerFor(await routesFor({pageUrl:'https://www.bedrijfsgeheugen.nl',reuse:true}),FONT);
  await handler(fakeRoute(FONT,calls));
  await handler(fakeRoute(FONT,calls));
  assert.deepEqual(calls.map(c=>c[0]),['fetch','fulfill','fulfill']);
  assert.equal(calls[2][1].headers['content-encoding'],undefined);
});

test('website lane checks route assets, and CLS gates against production stay cold',()=>{
  const source=name=>readFileSync(`tools/site-shell/${name}.mjs`,'utf8');
  for(const name of ['sitewide-mobile-interaction-browser-check','checkout-browser-check','homepage-context-slider-browser-check','homepage-toggle-browser-check','verify-targeted-website-routes','standalone-visibility-check','ui-visual-regression/browser-check','v18-header-menu-contrast-check','v18-megamenu-browser-check']){
    assert.match(source(name),/await serveHeavyMediaLocally\([^)]*pageUrl/,name);
  }
  for(const name of ['ui-visual-regression/browser-check','verify-targeted-website-routes']){
    assert.doesNotMatch(source(name),/serveHeavyMediaLocally\([^)]*reuse/,name);
  }
});
