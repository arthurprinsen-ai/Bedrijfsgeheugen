import { readFileSync } from 'node:fs';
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
  await mkdir(join(root, 'assets'));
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

test('HTML walkers leave dot directories such as the render cache alone', () => {
  for (const file of ['tools/site-shell/apply-i18n.mjs', 'tools/site-shell/apply-cms-runtime.mjs']) {
    assert.match(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /name\.startsWith\('\.'\)/, file);
  }
});
