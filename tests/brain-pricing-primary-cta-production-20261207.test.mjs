import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { injectGrowthMeasurement } from '../tools/seo-order-engine/measurement.mjs';
import { injectSeoGraph } from '../tools/seo-order-engine/schema.mjs';
import { validateLiveSeoOrderSet } from '../tools/seo-order-engine/live-readback.mjs';
import { normalizeConsultationLinks, CONSULTATION_URL } from '../tools/site-shell/finalize-site-contracts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://www.bedrijfsgeheugen.nl';
const registry = JSON.parse(await readFile(path.join(root, 'site/seo-order-map.json'), 'utf8'));
const pricing = registry.pages.find(entry => entry.route === `${origin}/prijzen`);
assert.equal(pricing?.primary_cta?.action, 'frisse-blik');
assert.equal(pricing.primary_cta.url, `${origin}/frisse-blik`);

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)')`, 'i'))?.slice(1).find(value => value !== undefined) ?? null;
const anchors = html => [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].map(match => match[0]);
const conversionAnchor = (html, url) => anchors(html).find(tag => attr(tag, 'href') === url && attr(tag, 'data-bg-revenue-link') === 'conversion');

function page(canonical, { money = false, english = false } = {}) {
  const attributes = money
    ? ` data-bg-page-role="money" data-bg-funnel-stage="${pricing.funnel_stage}" data-bg-intent="${escape(pricing.primary_intent)}" data-bg-intent-role="primary" data-bg-intent-owner="${canonical}"`
    : '';
  let html = `<!doctype html><html lang="${english ? 'en' : 'nl'}"><head><title>Synthetic pricing fixture</title><link rel="canonical" href="${canonical}"><meta name="bg-intent-owner" content="${canonical}"></head><body${attributes}><main${money ? ' data-bg-money-contract-version="native-v1"' : ''}><div class="held" data-bg-component="hero"><h1>Synthetic pricing fixture</h1></div><a href="${pricing.primary_cta.url}" data-bg-conversion="frisse-blik">Plan een Frisse Blik →</a><a href="${origin}/product">Product</a></main></body></html>`;
  html = injectSeoGraph(html, { canonical, title: 'Synthetic pricing fixture', description: 'Isolated build and audit regression fixture.', schema_type: 'Service' });
  return injectGrowthMeasurement(html, { ...pricing, canonical });
}

async function fixture(t, { other = false, english = false } = {}) {
  const directory = await mkdtemp(path.join(tmpdir(), 'original-pricing-cta-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await Promise.all(['site', 'config', ...(english ? ['en'] : [])].map(name => mkdir(path.join(directory, name), { recursive: true })));
  const entries = [pricing];
  if (other) entries.push({ ...pricing, route: `${origin}/synthetic-service`, primary_intent: 'synthetic service intent', primary_keyword: 'synthetic service keyword', secondary_keywords: [] });
  await Promise.all([
    writeFile(path.join(directory, 'site/seo-order-map.json'), JSON.stringify({ version: 1, pages: entries })),
    writeFile(path.join(directory, 'site/seo-locale-revenue-map.json'), JSON.stringify({ pages: [] })),
    readFile(path.join(root, 'config/commercial-offers-v1.json')).then(data => writeFile(path.join(directory, 'config/commercial-offers-v1.json'), data)),
    writeFile(path.join(directory, 'prijzen.html'), page(pricing.route, { money: true })),
    writeFile(path.join(directory, 'frisse-blik.html'), page(pricing.primary_cta.url)),
    writeFile(path.join(directory, 'product.html'), page(`${origin}/product`)),
    writeFile(path.join(directory, 'index.html'), page(`${origin}/`)),
    ...(other ? [writeFile(path.join(directory, 'synthetic-service.html'), page(`${origin}/synthetic-service`, { money: true }).replace(/<a\b[^>]*href="https:\/\/www\.bedrijfsgeheugen\.nl\/frisse-blik"[^>]*>[\s\S]*?<\/a>/g, ''))] : []),
    ...(english ? [
      writeFile(path.join(directory, 'en/prijzen.html'), page(`${origin}/en/prijzen`, { money: true, english: true })),
      writeFile(path.join(directory, 'en/frisse-blik.html'), page(`${origin}/en/frisse-blik`, { english: true })),
      writeFile(path.join(directory, 'en/product.html'), page(`${origin}/en/product`, { english: true })),
      writeFile(path.join(directory, 'en/index.html'), page(`${origin}/en/`, { english: true })),
    ] : []),
  ]);
  return directory;
}

function build(directory, relative) {
  return execFileSync(process.execPath, [path.join(root, relative)], {
    cwd: directory, encoding: 'utf8', timeout: 10000,
    env: { ...process.env },
  });
}
const readPricing = directory => readFile(path.join(directory, 'prijzen.html'), 'utf8');
const audit = html => validateLiveSeoOrderSet([{ path: 'live-prijzen.html', canonical: pricing.route, html }], { version: 1, pages: [pricing] });

test('actual commercial and revenue build preserve the original pricing conversion contract', async t => {
  const directory = await fixture(t);
  assert.deepEqual(audit(await readPricing(directory)), []);
  build(directory, 'tools/site-shell/apply-commercial-pricing-v1.mjs');
  const commercial = await readPricing(directory);
  assert.equal(anchors(commercial).some(tag => attr(tag, 'data-bg-conversion') === 'frisse-blik'), false);
  const commercialTrials = anchors(commercial).filter(tag => String(attr(tag, 'href')).includes('/afsluiten?'));
  const consultation = anchors(commercial).find(tag => attr(tag, 'href') === CONSULTATION_URL);
  assert.equal(attr(consultation, 'data-bg-conversion'), 'adviesgesprek');
  build(directory, 'tools/seo-order-engine/apply-revenue-links.mjs');
  const built = await readPricing(directory);
  assert.deepEqual(audit(built), []);
  const primary = conversionAnchor(built, pricing.primary_cta.url);
  assert.ok(primary, 'the existing original revenue CTA is retained');
  assert.equal(attr(primary, 'data-bg-revenue-cta'), pricing.primary_cta.action);
  assert.equal(attr(primary, 'data-bg-conversion'), pricing.primary_cta.action);
  assert.deepEqual(anchors(built).filter(tag => String(attr(tag, 'href')).includes('/afsluiten?')), commercialTrials);
  assert.equal(anchors(built).find(tag => attr(tag, 'href') === CONSULTATION_URL), consultation);
  assert.equal(normalizeConsultationLinks(built), built, 'the later original finalizer preserves the link and its distinct consultation action');
  build(directory, 'tools/seo-order-engine/apply-revenue-links.mjs');
  assert.equal(await readPricing(directory), built, 'same original build is idempotent');
});

test('the pricing marker does not relabel another page, English pricing, or an unrelated action', async t => {
  const directory = await fixture(t, { other: true, english: true });
  build(directory, 'tools/site-shell/apply-commercial-pricing-v1.mjs');
  build(directory, 'tools/seo-order-engine/apply-revenue-links.mjs');
  const other = conversionAnchor(await readFile(path.join(directory, 'synthetic-service.html'), 'utf8'), pricing.primary_cta.url);
  const english = conversionAnchor(await readFile(path.join(directory, 'en/prijzen.html'), 'utf8'), `${origin}/en/frisse-blik`);
  assert.ok(other);
  assert.ok(english);
  assert.equal(attr(other, 'data-bg-conversion'), null);
  assert.equal(attr(english, 'data-bg-conversion'), null);
  const built = await readPricing(directory);
  assert.equal(anchors(built).filter(tag => attr(tag, 'data-bg-conversion') === 'frisse-blik').length, 1);
  const mutated = built.replace('data-bg-conversion="frisse-blik"', 'data-bg-conversion="synthetic-other-action"');
  assert.deepEqual(audit(mutated), ['live-prijzen.html: primaire CTA is niet meetbaar gemarkeerd']);
});

function originalMeasurement({ explicit, consent, webdriver = false }) {
  const injected = injectGrowthMeasurement('<html><head></head><body><main></main></body></html>', { ...pricing, canonical: pricing.route });
  const script = injected.match(/<script id="bg-growth-measurement">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const listeners = new Map(), posts = [], store = new Map();
  let nextId = 0;
  const element = {
    href: pricing.primary_cta.url,
    getAttribute(name) {
      if (name === 'data-bg-conversion') return explicit ? pricing.primary_cta.action : null;
      if (name === 'data-bg-money-bound') return '1';
      return null;
    },
    hasAttribute() { return false; },
    closest(selector) { return selector === 'a' ? this : selector === 'main' ? {} : null; },
  };
  const attributes = { 'data-bg-page-role': 'money', 'data-bg-funnel-stage': pricing.funnel_stage, 'data-bg-intent': pricing.primary_intent };
  const location = new URL(pricing.route);
  const context = {
    URL, URLSearchParams, Blob, WeakSet, Date,
    crypto: { randomUUID: () => `synthetic-event-${++nextId}` },
    navigator: { webdriver, sendBeacon: () => true },
    localStorage: { getItem: key => key === 'bg_consent' && consent ? 'granted' : null },
    sessionStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
    window: { location, scrollY: 0, addEventListener() {} },
    document: {
      body: { getAttribute: name => attributes[name] ?? '' }, referrer: '', visibilityState: 'visible',
      documentElement: { scrollHeight: 100, clientHeight: 100 },
      querySelector: () => ({ href: pricing.route }),
      addEventListener: (name, callback) => listeners.set(name, callback),
    },
    setTimeout() {},
    fetch: (_url, options) => {
      const event = JSON.parse(options.body); posts.push(event);
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ accepted: true, event_id: event.event_id, queue: 'durable' }) });
    },
  };
  vm.runInNewContext(script, context, { timeout: 1000 });
  listeners.get('click')?.({ target: element });
  return posts.map(({ event_type, cta_action, canonical, target_canonical }) => ({ event_type, cta_action, canonical, target_canonical }));
}

test('the actual original tracker keeps href inference, consent, and automation suppression unchanged', () => {
  const inferred = originalMeasurement({ explicit: false, consent: true });
  const explicit = originalMeasurement({ explicit: true, consent: true });
  assert.deepEqual(explicit, inferred);
  assert.deepEqual(explicit.map(event => [event.event_type, event.cta_action]), [
    ['primary_cta_click', 'frisse-blik'], ['frisse_blik_start', 'frisse-blik'],
  ]);
  assert.deepEqual(originalMeasurement({ explicit: false, consent: false }), []);
  assert.deepEqual(originalMeasurement({ explicit: true, consent: false }), []);
  assert.deepEqual(originalMeasurement({ explicit: true, consent: true, webdriver: true }), []);
});
