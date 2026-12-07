import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normalizeConsultationLinks } from '../tools/site-shell/finalize-site-contracts.mjs';

const netlify=fs.readFileSync('netlify.toml','utf8');
const builderPath=fileURLToPath(new URL('../tools/site-shell/apply-commercial-pricing-v1.mjs',import.meta.url));
const moneyPagePath=fileURLToPath(new URL('../tools/site-shell/apply-money-page-order-conversion.mjs',import.meta.url));
const bookingUrl='https://calendly.com/arthur-prinsen/adviesgesprek-slimmer-geregeld';

function pricingFixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bg-consultation-pricing-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.mkdirSync(path.join(dir,'config'));
  fs.mkdirSync(path.join(dir,'en'));
  fs.copyFileSync('config/commercial-offers-v1.json',path.join(dir,'config/commercial-offers-v1.json'));
  for(const locale of ['nl','en']){
    const prefix=locale==='en'?'/en':'';
    const label=locale==='en'?'Schedule a Fresh Perspective':'Plan een Frisse Blik';
    const html=`<!doctype html><html lang="${locale}"><head><title>Pricing fixture</title></head><body><header><a href="https://www.bedrijfsgeheugen.nl${prefix}/frisse-blik" data-view="frisseblik-scan">${label} →</a></header><main>Original pricing</main></body></html>`;
    fs.writeFileSync(path.join(dir,locale==='en'?'en/prijzen.html':'prijzen.html'),html);
  }
  return dir;
}

function runPricing(dir){
  const run=spawnSync(process.execPath,[builderPath],{cwd:dir,encoding:'utf8',timeout:10000});
  assert.equal(run.status,0,run.stderr||run.stdout||String(run.error));
  return Object.fromEntries(['nl','en'].map(locale=>[locale,fs.readFileSync(path.join(dir,locale==='en'?'en/prijzen.html':'prijzen.html'),'utf8')]));
}

function moneyPageFixture(t){
  const dir=pricingFixture(t);
  const pricing=normalizeConsultationLinks(fs.readFileSync(new URL('../prijzen.html',import.meta.url),'utf8'));
  fs.writeFileSync(path.join(dir,'prijzen.html'),pricing);
  fs.writeFileSync(path.join(dir,'index.html'),'<html><body><main><div id="view-home"><a href="https://www.bedrijfsgeheugen.nl/zelfscan">Doe de gratis zelfscan</a><a href="https://www.bedrijfsgeheugen.nl/portal-v2/">Bereken je verlies</a></div></main></body></html>');
  fs.writeFileSync(path.join(dir,'product.html'),'<html><body><main><p class="intro">Product</p></main></body></html>');
  for(const file of ['bedrijfsprocessen-automatiseren.html','afas-koppeling.html','exact-online-koppeling.html','api-koppeling-laten-maken.html','power-bi-implementatie.html','ai-automatisering-mkb.html']){
    fs.writeFileSync(path.join(dir,file),normalizeConsultationLinks(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8')));
  }
  return dir;
}

function runMoneyPageGate(dir){
  return spawnSync(process.execPath,[moneyPagePath],{cwd:dir,encoding:'utf8',timeout:10000});
}

test('generated NL and EN pricing book the free consultation directly and retain the separate paid scan',t=>{
  const dir=pricingFixture(t);
  const separateReport='<html><body><form id="leadForm"><input type="checkbox" id="ldOk"><button>Vraag mijn rapport aan</button></form></body></html>';
  fs.writeFileSync(path.join(dir,'frisse-blik.html'),separateReport);
  const output=runPricing(dir);
  for(const locale of ['nl','en']){
    const html=output[locale];
    const expected=locale==='en'?'Book a free consultation (30 min)':'Plan gratis adviesgesprek (30 min)';
    const prefix=locale==='en'?'/en':'';
    const links=[...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(match=>match[0]);
    const booking=links.filter(link=>link.includes(`href="${bookingUrl}"`));
    assert.equal(booking.length,2,locale+' header and free service card');
    for(const link of booking){
      assert.ok(link.endsWith(`>${expected}</a>`),locale+' explicit free 30-minute label');
      assert.match(link,/data-bg-conversion="adviesgesprek"/);
      assert.doesNotMatch(link,/data-view=/);
    }
    assert.match(booking.find(link=>link.includes('cta dark')),/data-bg-page-role="money" data-bg-funnel-stage="decide"/);
    assert.ok(links.some(link=>link.includes(`href="https://www.bedrijfsgeheugen.nl${prefix}/contact?onderwerp=bedrijfsgeheugen-scan"`)),locale+' paid scan keeps its own destination');
    assert.match(html,/€\s*2\.950/);
    assert.doesNotMatch(html,/Plan een Frisse Blik|Schedule a Fresh Perspective/);
  }
  assert.equal(fs.readFileSync(path.join(dir,'frisse-blik.html'),'utf8'),separateReport,'report form and consent are untouched');
  assert.deepEqual(runPricing(dir),output,'repeated generator runs preserve the same NL and EN output');
});

test('an already generated Dutch pricing block repairs only its stale free consultation link',t=>{
  const dir=pricingFixture(t);
  const expected=runPricing(dir);
  const old=expected.nl.replaceAll(bookingUrl,'https://www.bedrijfsgeheugen.nl/frisse-blik')
    .replaceAll('Plan gratis adviesgesprek (30 min)','Plan een Frisse Blik →')
    .replaceAll('data-bg-conversion="adviesgesprek"','data-bg-conversion="frisse-blik"');
  assert.ok(old.includes('data-bg-commercial-pricing-v1'));
  fs.writeFileSync(path.join(dir,'prijzen.html'),old);
  assert.deepEqual(runPricing(dir),expected,'the Dutch early-return path must not preserve old booking routes');
});

test('normalized pricing passes the real money-page gate before the later commercial writer',t=>{
  const dir=moneyPageFixture(t);
  const before=fs.readFileSync(path.join(dir,'prijzen.html'),'utf8');
  assert.match(before,/<a\b[^>]*data-money-primary[^>]*href="https:\/\/calendly\.com\/arthur-prinsen\/adviesgesprek-slimmer-geregeld"[^>]*data-bg-conversion="adviesgesprek"/);
  const separateReport='<html><body><form id="leadForm"><input type="checkbox" id="ldOk"><button>Vraag mijn rapport aan</button></form></body></html>';
  fs.writeFileSync(path.join(dir,'frisse-blik.html'),separateReport);
  const run=runMoneyPageGate(dir);
  assert.equal(run.status,0,run.stderr||run.stdout||String(run.error));
  assert.match(run.stdout,/9 pages/);
  const gated=fs.readFileSync(path.join(dir,'prijzen.html'),'utf8');
  assert.equal(gated.replace(' data-money-order-contract="money-page-order-conversion-v2"',''),before,'the gate preserves the free consultation, paid offers and all page content');
  const output=runPricing(dir);
  for(const locale of ['nl','en']){
    assert.ok(output[locale].includes(`href="${bookingUrl}"`));
    assert.match(output[locale],/data-bg-conversion="adviesgesprek"/);
    assert.match(output[locale],/€\s*2\.950/);
    assert.ok(output[locale].includes(`href="https://www.bedrijfsgeheugen.nl${locale==='en'?'/en':''}/contact?onderwerp=bedrijfsgeheugen-scan"`));
  }
  assert.equal(fs.readFileSync(path.join(dir,'frisse-blik.html'),'utf8'),separateReport);
});

test('money-page gate rejects unrelated booking, paid scan, report and unmarked primary destinations',t=>{
  const cases=[
    ['generic contact',anchor=>anchor.replace(bookingUrl,'https://www.bedrijfsgeheugen.nl/contact')],
    ['paid scan',anchor=>anchor.replace(bookingUrl,'https://www.bedrijfsgeheugen.nl/contact?onderwerp=bedrijfsgeheugen-scan')],
    ['report form',anchor=>anchor.replace(bookingUrl,'https://www.bedrijfsgeheugen.nl/frisse-blik#leadForm')],
    ['different Calendly event',anchor=>anchor.replace(bookingUrl,'https://calendly.com/arthur-prinsen/paid-scan')],
    ['missing conversion marker',anchor=>anchor.replace(/\sdata-bg-conversion="adviesgesprek"/,'')],
    ['missing primary marker',anchor=>anchor.replace(/\sdata-money-primary\b/,'')],
  ];
  for(const [name,mutate] of cases){
    const dir=moneyPageFixture(t);
    const file=path.join(dir,'prijzen.html');
    const before=fs.readFileSync(file,'utf8');
    const broken=before.replace(/<a\b[^>]*\bdata-money-primary\b[^>]*>/gi,mutate);
    assert.notEqual(broken,before,name+' actually changes the primary link');
    fs.writeFileSync(file,broken);
    const run=runMoneyPageGate(dir);
    assert.notEqual(run.status,0,name);
    assert.match(run.stderr,/prijzen\.html: final built money page has no valid primary conversion CTA/,name);
  }
});

test('money-page gate retains explicit risk reversal, the homepage scan and marked consultation contract',t=>{
  const dir=moneyPageFixture(t);
  const file=path.join(dir,'prijzen.html');
  const pricing=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,pricing.replaceAll(/geen verplichting/gi,'op afspraak'));
  const missingRisk=runMoneyPageGate(dir);
  assert.notEqual(missingRisk.status,0);
  assert.match(missingRisk.stderr,/prijzen\.html: final built money page has no explicit risk reversal/);
  fs.writeFileSync(file,pricing);
  const other=path.join(dir,'afas-koppeling.html');
  const consultation=fs.readFileSync(other,'utf8').replace(/<a\b[^>]*\bdata-money-primary\b[^>]*>/gi,anchor=>
    anchor.replace(/\bhref=(["'])[^"']+\1/i,`href="${bookingUrl}"`).replace(/^<a\b/,'<a data-bg-conversion="adviesgesprek"')
  );
  fs.writeFileSync(other,consultation);
  const marked=runMoneyPageGate(dir);
  assert.equal(marked.status,0,marked.stderr||marked.stdout);
  fs.writeFileSync(other,consultation.replaceAll(' data-bg-conversion="adviesgesprek"',''));
  const unmarked=runMoneyPageGate(dir);
  assert.notEqual(unmarked.status,0);
  assert.match(unmarked.stderr,/afas-koppeling\.html: final built money page has no valid primary conversion CTA/);
  fs.writeFileSync(other,consultation);
  const home=path.join(dir,'index.html');
  fs.writeFileSync(home,fs.readFileSync(home,'utf8').replace('https://www.bedrijfsgeheugen.nl/zelfscan',bookingUrl));
  const changedHome=runMoneyPageGate(dir);
  assert.notEqual(changedHome.status,0);
  assert.match(changedHome.stderr,/incomplete prior homepage projection/);
});

test('commercial pricing still runs after SEO order enrichment so last-writer protection remains required',()=>{
  const command=netlify.match(/command\s*=\s*"([^"]+)"/)?.[1]||'';
  assert.equal(command,'node tools/ci/netlify-build-entry.mjs');
  const entry=fs.readFileSync('tools/ci/netlify-build-entry.mjs','utf8');
  const seo=entry.indexOf("['seo-apply','tools/seo-order-engine/apply.mjs']");
  const pricing=entry.indexOf("['commercial-pricing','tools/site-shell/apply-commercial-pricing-v1.mjs']");
  assert.ok(seo>=0&&pricing>seo,'commercial pricing must remain explicitly guarded as the later writer');
});
