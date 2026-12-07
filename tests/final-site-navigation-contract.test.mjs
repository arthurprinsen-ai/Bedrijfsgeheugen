import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  finalizeNavigationHtml,
  verifyFinalNavigationHtml,
  assertIndexableRouteHtml,
  normalizeConsultationLinks,
} from '../tools/site-shell/finalize-site-contracts.mjs';
import { PUBLIC_PAGE_EXCLUDES } from '../tools/site-shell/contracts.mjs';

const staleHomepage = `<!doctype html><html><head><title>Home</title></head><body>
<header class="v17-header"><nav>
  <a href="https://www.bedrijfsgeheugen.nl/product" data-view="product">Platform</a>
  <a href="https://www.bedrijfsgeheugen.nl/blog/" data-view="resources">Kennis</a>
  <a href="https://www.bedrijfsgeheugen.nl/blog/">Blog</a>
  <a class="cta" href="https://www.bedrijfsgeheugen.nl/frisse-blik" data-view="frisseblik-scan" data-bg-conversion="frisse-blik">Plan een Frisse Blik →</a>
</nav></header>
<aside class="v18-mobile-drawer"><a href="https://www.bedrijfsgeheugen.nl/bedrijfsgeheugen" data-view="product">Platform</a><a href="https://www.bedrijfsgeheugen.nl/blog/" data-view="resources">Kennis</a><a href="https://www.bedrijfsgeheugen.nl/blog/">Blog</a><a class="bgkop-mcta" href="https://www.bedrijfsgeheugen.nl/frisse-blik" data-view="frisseblik-scan">Plan een Frisse blik &rarr;</a></aside>
<main><h1>Home</h1></main></body></html>`;

const finalized = finalizeNavigationHtml(staleHomepage);
assert.ok(finalized.includes('href="https://www.bedrijfsgeheugen.nl/kennis/" data-view="resources">Kennis</a>'));
assert.ok(finalized.includes('href="https://www.bedrijfsgeheugen.nl/blog/">Blog</a>'));
assert.equal((finalized.match(/href="https:\/\/www\.bedrijfsgeheugen\.nl\/product"[^>]*>Platform<\/a>/g) || []).length, 2, 'desktop en mobiel Platform moeten allebei naar /product wijzen');
assert.ok(!finalized.includes('href="https://www.bedrijfsgeheugen.nl/bedrijfsgeheugen" data-view="product">Platform</a>'));
assert.doesNotThrow(() => verifyFinalNavigationHtml(finalized, 'index.html'));
assert.throws(() => verifyFinalNavigationHtml(staleHomepage, 'index.html'), /Kennis.*blog|kennis\/|final/i);
assert.equal(finalizeNavigationHtml(finalized), finalized, 'finalizer moet idempotent zijn');

const bookingUrl = 'https://calendly.com/arthur-prinsen/adviesgesprek-slimmer-geregeld';
const bookingLinks = [...finalized.matchAll(/<a\b[^>]*href="https:\/\/calendly\.com\/arthur-prinsen\/adviesgesprek-slimmer-geregeld"[^>]*>[\s\S]*?<\/a>/g)];
assert.equal(bookingLinks.length, 2, 'desktop en mobiel openen direct de bestaande Calendly-afspraak');
for (const [link] of bookingLinks) {
  assert.match(link, /data-bg-conversion="adviesgesprek"/);
  assert.match(link, />Plan gratis adviesgesprek \(30 min\)<\/a>$/);
  assert.doesNotMatch(link, /data-view=/, 'de homepage-router mag de externe afspraak niet onderscheppen');
}
const englishBooking = normalizeConsultationLinks('<html lang="en"><a href="https://www.bedrijfsgeheugen.nl/en/frisse-blik" data-view="frisseblik-scan">Schedule a Fresh Perspective →</a></html>');
assert.equal(englishBooking, `<html lang="en"><a href="${bookingUrl}" data-bg-conversion="adviesgesprek">Book a free consultation (30 min)</a></html>`);
assert.equal(normalizeConsultationLinks(englishBooking), englishBooking);
for (const label of ['Book a Fresh Perspective →', 'Book a Fresh Look &rarr;']) {
  const source = `<html lang="en"><a href="https://www.bedrijfsgeheugen.nl/en/frisse-blik" data-view="frisseblik-scan">${label}</a></html>`;
  assert.equal(normalizeConsultationLinks(source), englishBooking, 'the deployed and legacy static English labels use the same direct booking');
}

const separateActions = `<a href="https://www.bedrijfsgeheugen.nl/frisse-blik">Doe eerst de Frisse blik</a>
<a href="https://www.bedrijfsgeheugen.nl/zelfscan">Start de gratis zelfscan</a>
<a href="https://www.bedrijfsgeheugen.nl/contact?onderwerp=bedrijfsgeheugen-scan">Bespreek Bedrijfsgeheugen Scan →</a>
<a href="https://www.bedrijfsgeheugen.nl/frisse-blik#leadForm">Plan een Frisse Blik →</a>
<form id="leadForm"><input id="ldOk" type="checkbox"><button type="submit">Vraag mijn rapport aan</button></form>
<a href="https://example.com/frisse-blik">Plan een Frisse Blik →</a>`;
assert.equal(normalizeConsultationLinks(separateActions), separateActions, 'scan, betaald aanbod, rapportformulier en externe links blijven exact gescheiden');

const cache = JSON.parse(await readFile(new URL('../config/bg-static-i18n-en.d/2026-12-07-direct-consultation-cta.json', import.meta.url), 'utf8'));
assert.equal(cache['Plan gratis adviesgesprek (30 min)'], 'Book a free consultation (30 min)', 'de finale NL-label heeft een statische Engelse vertaling');

const kennisRoute = `<!doctype html><html><head>
<title>Kennisbank | Bedrijfsgeheugen</title>
<meta name="description" content="Gidsen, modellen en hulpmiddelen voor digitalisering, AI en kennisborging in het mkb.">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://www.bedrijfsgeheugen.nl/kennis/">
</head><body><h1>Kennisbank</h1></body></html>`;
const blogRoute = kennisRoute.replaceAll('/kennis/', '/blog/').replaceAll('Kennisbank', 'Blog');
assert.doesNotThrow(() => assertIndexableRouteHtml(kennisRoute, 'https://www.bedrijfsgeheugen.nl/kennis/', 'kennis/index.html'));
assert.doesNotThrow(() => assertIndexableRouteHtml(blogRoute, 'https://www.bedrijfsgeheugen.nl/blog/', 'blog/index.html'));
assert.throws(() => assertIndexableRouteHtml(kennisRoute.replace('index, follow', 'noindex, follow'), 'https://www.bedrijfsgeheugen.nl/kennis/', 'kennis/index.html'), /noindex/i);

assert.ok(PUBLIC_PAGE_EXCLUDES.has('shell-gate-canonical-source.html'), 'canonical shell diagnostic source mag nooit als publieke route worden gevalideerd');
assert.ok(PUBLIC_PAGE_EXCLUDES.has('shell-gate-failed-page.html'), 'canonical shell failed-page artifact mag nooit als publieke route worden gevalideerd');

const releaseScript = await readFile(new URL('../tools/bouw-release-evidence.mjs', import.meta.url), 'utf8');
const isolatePos = releaseScript.indexOf('await isolateStandalonePages()');
const finalizePos = releaseScript.indexOf('await finalizeSiteContracts()');
assert.ok(isolatePos >= 0, 'release boundary moet standalone pagina-transformer blijven uitvoeren');
assert.ok(finalizePos > isolatePos, 'final navigation contract moet NA de laatste HTML-transformer draaien');

test('the existing post-locale coherence phase repairs the English Frisse Blik shell and preserves separate scan actions', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'bg-consultation-coherence-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'en'));
  const paths = ['frisse-blik.html', 'en/frisse-blik.html', 'shell-gate-canonical-source.html'];
  for (const path of paths) {
    const english = path.startsWith('en/');
    const label = english ? 'Book a Fresh Perspective →' : 'Plan een Frisse Blik →';
    const scanUrl = 'https://www.bedrijfsgeheugen.nl' + (english ? '/en' : '') + '/frisse-blik';
    const link = `<a class="cta" href="${scanUrl}" data-view="frisseblik-scan">${label}</a>`;
    const source = `<!doctype html><html lang="${english ? 'en' : 'nl'}"><head><title>Consultation fixture</title></head><body><header class="v17-header">${link}</header><aside class="v18-mobile-drawer">${link}</aside><main>${separateActions}</main></body></html>`;
    await writeFile(join(dir, path), source);
  }
  const coherencePath = fileURLToPath(new URL('../tools/site-shell/finalize-website-coherence-v1.mjs', import.meta.url));
  const run = () => {
    const result = spawnSync(process.execPath, [coherencePath], { cwd: dir, encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 0, result.stderr || result.stdout || String(result.error));
  };
  run();
  const outputs = {};
  for (const path of paths) {
    const html = await readFile(join(dir, path), 'utf8');
    outputs[path] = html;
    const label = path.startsWith('en/') ? 'Book a free consultation (30 min)' : 'Plan gratis adviesgesprek (30 min)';
    assert.equal(html.split(`href="${bookingUrl}"`).length - 1, 2, path + ' desktop and mobile direct booking');
    assert.equal(html.split(`>${label}</a>`).length - 1, 2, path + ' correct locale');
    assert.doesNotMatch(html, /data-view="frisseblik-scan"/);
    assert.ok(html.includes(separateActions), path + ' report form, scans and paid offer unchanged');
  }
  assert.equal(outputs['frisse-blik.html'].match(/<header\b[^>]*>[\s\S]*?<\/header>/)[0], outputs['shell-gate-canonical-source.html'].match(/<header\b[^>]*>[\s\S]*?<\/header>/)[0], 'the canonical shell fixture receives the same header');
  run();
  for (const path of paths) assert.equal(await readFile(join(dir, path), 'utf8'), outputs[path], path + ' coherence is idempotent');
  const entry = await readFile(new URL('../tools/ci/netlify-build-entry.mjs', import.meta.url), 'utf8');
  const localePos = entry.indexOf("['localized-routes','tools/site-shell/build-localized-routes.mjs']");
  const coherencePos = entry.indexOf("['website-coherence','tools/site-shell/finalize-website-coherence-v1.mjs']");
  const validationPos = entry.indexOf("['locale-validation','tools/seo-order-engine/validate-locales.mjs']");
  assert.ok(localePos >= 0 && coherencePos > localePos && validationPos > coherencePos, 'English navigation is repaired after localization and before locale validation');
});

console.log('final site navigation contract: OK');
