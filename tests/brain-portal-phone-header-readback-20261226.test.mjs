import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const load=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');

test('phones hide the CSV launcher in the header and reach the same dialog from More',async()=>{
 const [css,actions]=await Promise.all([load('portal-v2/data-import.css'),load('portal-v2/global-actions-ui.js')]);
 const phone=css.slice(css.indexOf('@media(max-width:760px)'));
 assert.ok(phone.startsWith('@media(max-width:760px)'));
 assert.match(phone,/\.bg-import-launch\{display:none!important\}/);
 assert.match(actions,/dataset\.mobileDataImport='true'/);
 assert.match(actions,/getElementById\('portalDataImportButton'\)\?\.click\(\)/);
});

test('the demo shell adds no second title behind the greeting',async()=>{
 const css=await load('portal-v2/demoai-shell.css');
 assert.doesNotMatch(css,/\.welcome h1:after/);
});

test('a failed desktop readback cannot hide the mobile readback, and the job stays red',async()=>{
 const flow=await load('.github/workflows/portal-v2-production-dom-readback.yml');
 assert.match(flow,/id: release_fence/);
 const step=flow.slice(flow.indexOf('- name: Read back hydrated mobile demoAI shell'),flow.indexOf('- name: Capture exact-head PR visual baseline'));
 assert.match(step,/if: \$\{\{ !cancelled\(\) && steps\.release_fence\.outcome == 'success' \}\}/);
 assert.doesNotMatch(flow,/continue-on-error/);
});

test('the 28-page sweep spaces its page loads and still fails on a provider block',async()=>{
 const spec=await load('tests/integration/portal-v2-production-full-parity.spec.js');
 const pause=Number(spec.match(/PAGE_LOAD_PAUSE_MS=SWEEP_URL===BASE_URL\?([\d_]+):0/)?.[1].replaceAll('_',''));
 assert.ok(pause>=2000);
 assert.match(spec,/waitForTimeout\(PAGE_LOAD_PAUSE_MS\);\s+await gotoPortalPage\(page,pageId\)/);
 assert.match(spec,/await requirePortalReadbackResponse\(response,pageId\)/);
});
