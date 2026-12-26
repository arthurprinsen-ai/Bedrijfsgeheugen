import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

const load=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');

test('the long sweep uses the copy, every other production test stays live',async()=>{
 const spec=await load('tests/integration/portal-v2-production-full-parity.spec.js');
 assert.match(spec,/const SWEEP_URL=process\.env\.PORTAL_EXACT_COPY_URL\|\|BASE_URL;/);
 assert.match(spec,/page\.goto\(`\$\{SWEEP_URL\}\/portal-v2\/\?page=/);
 assert.match(spec,/await bootDemo\(page,width,height,SWEEP_URL\);/);
 assert.match(spec,/await bootDemo\(page\);/);
 assert.match(spec,/page\.goto\(`\$\{BASE_URL\}\/portal-v2\/\?bg_global_parity=/);
 for(const name of ['standalone','csrd','canvassen','overview-navigation','legacy-algorithm-parity','model-catalog'])
  assert.doesNotMatch(await load(`tests/integration/portal-v2-production-${name}.spec.js`),/PORTAL_EXACT_COPY_URL/,name);
});

test('the copy is served after the release fence and before the live readback',async()=>{
 const flow=await load('.github/workflows/portal-v2-production-dom-readback.yml');
 const at=['id: release_fence','bash tools/ci/portal-exact-source-copy.sh','- name: Read back Portal V2 DOM'].map(x=>flow.indexOf(x));
 assert.ok(at[0]>0&&at[0]<at[1]&&at[1]<at[2]);
});

test('the copy must match production byte for byte or the step fails',async()=>{
 const script=await load('tools/ci/portal-exact-source-copy.sh');
 assert.match(script,/cmp --silent "\$published" "\$dir\/portal-v2\/\$file" \|\| \{ echo "::error::PORTAL_COPY_DIFFERS_FROM_PRODUCTION/);
 assert.match(script,/--bind 127\.0\.0\.1/);
 assert.doesNotMatch(script,/user-agent|--insecure|\s-k\s|cookie/i);
 const bad=spawnSync('bash',['tools/ci/portal-exact-source-copy.sh'],{encoding:'utf8',env:{...process.env,PORTAL_EXPECTED_SHA:'main'}});
 assert.equal(bad.status,1);
 assert.match(bad.stdout,/PORTAL_COPY_SHA_INVALID/);
});
