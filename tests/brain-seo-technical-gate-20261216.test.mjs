import { auditRenderedHrefs } from '../tools/site-shell/sitewide-href-integrity.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditBuiltSite, isBlocking } from '../tools/seo-technical/gate.mjs';
import { normalizeSite } from '../tools/seo-technical/normalize.mjs';

const origin = 'https://www.bedrijfsgeheugen.nl';
const description = 'A description that is long enough to satisfy the advisory length rule of the technical audit.';

const page = (url, body, extraHead = '') => `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Page ${url}</title><meta name="description" content="${description} ${url}"><link rel="canonical" href="${origin}${url}">${extraHead}</head>
<body><h1>Heading</h1>${body}</body></html>`;

async function fixture(home) {
  const root = await mkdtemp(join(tmpdir(), 'seo-technical-'));
  await mkdir(join(root, 'assets', 'merk'), { recursive: true });
  await writeFile(join(root, 'assets', 'merk', 'banner-instagram-tegel.jpg'), 'share image');
  // Smallest header the size reader needs: a 4x2 GIF.
  await writeFile(join(root, 'assets', 'a.gif'), Buffer.from([71, 73, 70, 56, 57, 97, 4, 0, 2, 0, 0, 0, 0]));
  await writeFile(join(root, 'netlify.toml'), '[[redirects]]\nfrom = "/old"\nto = "/target"\nstatus = 301\nforce = true\n');
  await writeFile(join(root, 'sitemap.xml'), `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/target</loc></url></urlset>`);
  await writeFile(join(root, 'index.html'), page('/', home));
  await writeFile(join(root, 'target.html'), page('/target', '<a href="/">Home</a>'));
  return root;
}

const blocking = async root => (await auditBuiltSite(root, origin)).issues.filter(isBlocking).map(i => i.rule);

test('the normalizer repairs redirecting links, social tags and image sizes', async () => {
  const root = await fixture(`<a href="/old">Read more</a><img src="/assets/a.gif" alt="chart">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","url":"${origin}/old"}</script>`);
  try {
    const before = await blocking(root);
    for (const rule of ['link-redirects', 'jsonld-url-redirects', 'img-dimensions-missing', 'og-missing']) assert.ok(before.includes(rule), rule);
    await normalizeSite(root, origin);
    assert.deepEqual(await blocking(root), []);
    const html = await readFile(join(root, 'index.html'), 'utf8');
    assert.match(html, /<a href="\/target">Read more<\/a>/);
    assert.match(html, /width="4" height="2" data-bg-dim/);
    assert.match(html, /id="bg-img-dim"/);
    await normalizeSite(root, origin);
    assert.equal(await readFile(join(root, 'index.html'), 'utf8'), html, 'a second run changes nothing');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('each stylesheet ships once and share images point at the final file', async () => {
  const base = '<style>.a{color:red}</style>';
  const layered = '<style>@layer base{.b{color:blue}}</style>';
  const root = await fixture('<a href="/target">Target</a>');
  try {
    await writeFile(join(root, 'netlify.toml'), '[[redirects]]\nfrom = "/share.png"\nto = "/assets/a.gif"\nstatus = 301\nforce = true\n');
    const head = `<meta property="og:image" content="${origin}/share.png">${base}\n<style>.a{color:green}</style>\n${base}\n${layered}${layered}`;
    await writeFile(join(root, 'index.html'), page('/', '<a href="/target">Target</a>', head));
    const before = await blocking(root);
    for (const rule of ['style-duplicate', 'social-image-redirects']) assert.ok(before.includes(rule), rule);
    await normalizeSite(root, origin);
    assert.deepEqual(await blocking(root), []);
    const html = await readFile(join(root, 'index.html'), 'utf8');
    assert.equal(html.split(base).length, 2, 'one copy stays');
    assert.ok(html.indexOf('.a{color:green}') < html.indexOf(base), 'the last copy stays, so the cascade is unchanged');
    assert.equal(html.split(layered).length, 3, 'layered styles keep their order');
    assert.match(html, /content="https:\/\/www\.bedrijfsgeheugen\.nl\/assets\/a\.gif"/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('broken links and missing headings block the build', async () => {
  const root = await fixture('<a href="/does-not-exist">Gone</a><a href="/target">Target</a><h2></h2>');
  try {
    await normalizeSite(root, origin);
    const rules = await blocking(root);
    assert.ok(rules.includes('link-broken'));
    assert.ok(rules.includes('heading-empty'));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('blog articles and text length advice never stop the publisher', () => {
  assert.equal(isBlocking({ rule: 'link-broken', url: `${origin}/blog/some-article` }), false);
  assert.equal(isBlocking({ rule: 'title-long', url: `${origin}/prijzen` }), false);
  assert.equal(isBlocking({ rule: 'link-broken', url: `${origin}/prijzen` }), true);
});

test('the production build runs the normalizer and the gate', async () => {
  const entry = await readFile(new URL('../tools/ci/netlify-build-entry.mjs', import.meta.url), 'utf8');
  const sitemap = entry.indexOf("'sitemap'");
  const normalize = entry.indexOf('tools/seo-technical/normalize.mjs');
  const gate = entry.indexOf('tools/seo-technical/gate.mjs');
  assert.ok(sitemap > 0 && normalize > sitemap && gate > normalize);
});

test('the noindex demo portal is an accepted link target, other unlisted portal paths are not', () => {
  const check = href => auditRenderedHrefs({ route: '/a', hrefs: [href], expectedCount: 1, sitemapRoutes: ['/a'] }).failures;
  assert.deepEqual(check('/portaal/demo'), []);
  assert.deepEqual(check('/portaal/onbekend'), ['INTERNAL_TARGET_NOT_IN_FINAL_SITEMAP:/portaal/onbekend']);
});

// Website customer vocabulary is a part of the existing website release contract.
import './site-shell-customer-language.test.mjs';

test('website technical gate rejects reintroduced internal product labels in the final built HTML',async()=>{
  const root=await fixture('<a href="/target">Powerhouse Agents</a>');
  try {const result=await auditBuiltSite(root,origin);assert.ok(result.issues.some(x=>x.rule==='customer-language'&&isBlocking(x)));}
  finally {await rm(root,{recursive:true,force:true});}
});
