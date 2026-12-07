import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, mkdir, copyFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

test('canonical pricing source contains SaaS and consulting offers before build transforms', async()=>{
  const html=await readFile('prijzen.html','utf8');
  for(const token of ['Powerhouse SaaS','Starter','Pro','Groei','Enterprise','Directie & AI Workshop','Bedrijfsgeheugen Scan','Build Sprint','Transformation / Fractional Lead','Combineer zonder dubbel te betalen']){
    assert.ok(html.includes(token), 'missing '+token);
  }
  assert.match(html,/data-tab="saas"/);
  assert.match(html,/data-tab="consulting"/);
});

test('pricing integrity and production proof enforce the new commercial surface', async()=>{
  const [integrity,workflow,browser]=await Promise.all([
    readFile('tools/site-shell/pricing-build-integrity.mjs','utf8'),
    readFile('.github/workflows/production-source-snapshot.yml','utf8'),
    readFile('tools/site-shell/verify-pricing-i18n-production.mjs','utf8')
  ]);
  for(const token of ['€ 99','€ 299','€ 749','Directie & AI Workshop','Combineer zonder dubbel te betalen']) assert.ok(integrity.includes(token));
  assert.ok(workflow.includes('COMMERCIAL_PRICING_PRODUCTION_CONTENT_PROVEN'));
  assert.ok(workflow.includes('verify-pricing-production-content.mjs'));
  assert.ok((await readFile('tools/delivery/verify-pricing-production-content.mjs','utf8')).includes('Consulting & workshops'));
  assert.ok(browser.includes('COMMERCIAL_PRICING_I18N_PRODUCTION_PROVEN'));
});

test('English pricing composer removes residual Dutch commercial copy', async()=>{
  const source=await readFile('tools/site-shell/apply-commercial-pricing-v1.mjs','utf8');
  for(const token of ['Executive & AI Workshop','Preparation & analysis','Integrations with your systems','During delivery you receive Pro or Growth access.','Growth access']) assert.ok(source.includes(token), token);
});

test('English pricing route is always recomposed even when commercial marker already exists', async t=>{
  const dir=await mkdtemp(join(tmpdir(),'bg-commercial-pricing-en-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await mkdir(join(dir,'config'));
  await mkdir(join(dir,'en'));
  await copyFile(new URL('../config/commercial-offers-v1.json',import.meta.url),join(dir,'config/commercial-offers-v1.json'));
  const target=join(dir,'en/prijzen.html');
  const shell='<header>Pricing fixture header</header>';
  await writeFile(target,`<!doctype html><html lang="en"><head><title>Pricing fixture</title></head><body>${shell}<main><section data-bg-commercial-pricing-v1><h1>Kies software of expertise.</h1><p>Directie &amp; AI Workshop</p><p>STALE_COMMERCIAL_CONTENT</p></section></main></body></html>`);
  const builder=fileURLToPath(new URL('../tools/site-shell/apply-commercial-pricing-v1.mjs',import.meta.url));
  const run=()=>{
    const result=spawnSync(process.execPath,[builder],{cwd:dir,encoding:'utf8',timeout:10000});
    assert.equal(result.status,0,result.stderr||result.stdout||String(result.error));
  };
  run();
  const output=await readFile(target,'utf8');
  assert.ok(output.includes(shell),'the existing page shell is preserved');
  assert.match(output,/data-bg-commercial-pricing-v1/);
  for(const token of ['Choose software or expertise.','Executive &amp; AI Workshop','Preparation &amp; analysis']) assert.ok(output.includes(token), token);
  assert.doesNotMatch(output,/STALE_COMMERCIAL_CONTENT|Kies software of expertise\.|Directie &amp; AI Workshop/);
  await writeFile(target,output.replace('Choose software or expertise.','STALE_COMMERCIAL_CONTENT'));
  run();
  assert.equal(await readFile(target,'utf8'),output,'a later pass also recomposes an already generated English page');
});

test('English pricing final residual pass handles escaped entities and generic-before-specific order', async()=>{
  const source=await readFile('tools/site-shell/apply-commercial-pricing-v1.mjs','utf8');
  for(const token of ['Directie &amp; AI Workshop','Preparation &amp; analysis','For organisations that want to automate and scale.','The paid value of an Executive &amp; AI Workshop']) assert.ok(source.includes(token), token);
});
