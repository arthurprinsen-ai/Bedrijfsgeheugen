import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localMediaPath,serveHeavyMediaLocally} from '../tools/ci/serve-heavy-media-locally.mjs';

test('the hero video resolves to the checkout and nothing outside assets does',()=>{
  assert.match(localMediaPath('https://www.bedrijfsgeheugen.nl/assets/hero-shanghai-v2.mp4'),/assets[\\/]hero-shanghai-v2\.mp4$/);
  assert.equal(localMediaPath('https://example.test/assets/..%2f..%2fpackage.json'),null);
  assert.equal(localMediaPath('https://example.test/assets/missing.mp4'),null);
});

test('only video requests are routed away from the network',async()=>{
  let pattern,handler;
  await serveHeavyMediaLocally({route:async(p,h)=>{pattern=p;handler=h;}});
  assert.ok(pattern.test('https://x.test/assets/hero-shanghai-v2.mp4'));
  assert.ok(!pattern.test('https://x.test/assets/fonts/a.woff2'));
  const calls=[];
  handler({request:()=>({url:()=>'https://x.test/assets/hero-shanghai-v2.mp4'}),fulfill:o=>calls.push(['local',o.path.endsWith('.mp4')]),continue:()=>calls.push(['network'])});
  assert.deepEqual(calls,[['local',true]]);
});

test('every browser check against production installs the guard',()=>{
  for(const file of ['tools/site-shell/website-cross-browser-assurance.mjs','scripts/brain/quality/frontend-deep-audit.mjs','tools/site-shell/ui-visual-regression/browser-check.mjs','tools/site-shell/standalone-visibility-check.mjs','tools/site-shell/v18-header-menu-contrast-check.mjs','tools/site-shell/v18-megamenu-browser-check.mjs']){
    assert.match(readFileSync(file,'utf8'),/await serveHeavyMediaLocally\(/,file);
  }
  assert.match(readFileSync('tests/brain-quality-performance/powerhouse-smoke.js','utf8'),/'Accept-Encoding': 'br, gzip'/);
});
