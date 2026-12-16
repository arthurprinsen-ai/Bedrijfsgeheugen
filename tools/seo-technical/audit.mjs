// Full technical SEO audit of a deployed site (read-only).
// Usage: node tools/seo-technical/audit.mjs [origin] [--json]
// --json prints every issue as JSON to stdout instead of the summary.
import { parsePage, auditPage, auditSite, isNoindex, siteContext, socialImagesOf } from './rules.mjs';

const args = process.argv.slice(2);
const jsonAt = args.indexOf('--json');
const asJson = jsonAt >= 0 && args.splice(jsonAt, 1).length > 0;
const ORIGIN = (args[0] || 'https://www.bedrijfsgeheugen.nl').replace(/\/$/, '');
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; BG-SEO-Audit/2.0)' };

async function fetchRaw(url, method) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, { method, headers: UA, redirect: 'manual', signal: AbortSignal.timeout(30000) });
    } catch (error) {
      if (attempt >= 2) return { status: 0, headers: new Headers(), text: async () => '', error };
    }
  }
}
async function pool(items, size, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) await fn(items[i++]); }));
}

const resolved = new Map();
async function resolveUrl(url) {
  if (resolved.has(url)) return resolved.get(url);
  let current = url; let first = ''; let status = 0; let headers;
  for (let hop = 0; hop < 6; hop++) {
    let response = await fetchRaw(current, 'HEAD');
    if (response.status === 405 || response.status === 0) response = await fetchRaw(current, 'GET');
    status = response.status; headers = response.headers;
    const location = status >= 300 && status < 400 ? headers.get('location') : '';
    if (!location) break;
    current = new URL(location, current).href;
    first ||= current;
  }
  const result = { status, location: first, final: current, robots: headers?.get('x-robots-tag') || '' };
  resolved.set(url, result);
  return result;
}

const siteIssues = [];
const add = (rule, url, detail = '') => siteIssues.push({ rule, url, detail });

const sitemapXml = await (await fetchRaw(`${ORIGIN}/sitemap.xml`, 'GET')).text();
const urls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
if (!urls.length) { console.error('SEO_AUDIT_SITEMAP_EMPTY'); process.exit(2); }
if (new Set(urls).size !== urls.length) add('sitemap-duplicate', `${ORIGIN}/sitemap.xml`);

const pages = new Map();
await pool(urls, 6, async url => {
  const response = await fetchRaw(url, 'GET');
  if (response.status !== 200) { add('sitemap-url-not-200', url, `${response.status} ${response.headers.get('location') || ''}`); return; }
  if (/noindex/i.test(response.headers.get('x-robots-tag') || '')) add('sitemap-url-noindex', url, 'x-robots-tag');
  const page = parsePage(await response.text());
  if (isNoindex(page)) add('sitemap-url-noindex', url, 'meta');
  pages.set(url, page);
});

// Resolve every internal target once before the synchronous rules run.
const targets = new Set();
for (const [url, page] of pages) {
  const refs = [...page.anchors.map(a => a.href), ...page.assets, ...socialImagesOf(page), ...page.jsonLd.flatMap(raw => raw.match(/https:\/\/www\.[^"\\\s]+/g) || [])];
  for (const ref of refs) {
    if (!ref || /^(mailto:|tel:|sms:|data:|javascript:|#)/i.test(ref)) continue;
    try { const t = new URL(ref, url); t.hash = ''; if (t.origin === ORIGIN && !pages.has(t.href)) targets.add(t.href); } catch {}
  }
}
for (const url of pages.keys()) resolved.set(url, { status: 200, location: '', final: url, robots: '' });
await pool([...targets], 8, resolveUrl);

const ctx = { ...siteContext(ORIGIN, pages), resolve: url => resolved.get(url) };
const issues = [...siteIssues, ...[...pages].flatMap(([url, page]) => auditPage(url, page, ctx)), ...auditSite(pages, ctx)];

// Indexable pages that other pages link to but the sitemap does not list.
await pool([...targets], 6, async url => {
  const r = resolved.get(url);
  if (r.status !== 200 || r.location || /\.[a-z0-9]{2,5}($|\?)/i.test(new URL(url).pathname) || url.includes('?')) return;
  if (/noindex/i.test(r.robots)) return;
  const response = await fetchRaw(url, 'GET');
  if (!/html/.test(response.headers.get('content-type') || '')) return;
  const page = parsePage(await response.text());
  const canonical = page.links.find(l => l.rel === 'canonical')?.href;
  if (!isNoindex(page) && canonical === url) issues.push({ rule: 'indexable-not-in-sitemap', url, detail: '' });
});

// Host, protocol, 404 and crawl files.
const host = new URL(ORIGIN).hostname;
if (host.startsWith('www.')) {
  for (const variant of [`http://${host}/`, `https://${host.slice(4)}/`, `http://${host.slice(4)}/`]) {
    const r = await resolveUrl(variant);
    if (r.final !== `${ORIGIN}/`) issues.push({ rule: 'host-redirect', url: variant, detail: r.final });
  }
}
const missing = await fetchRaw(`${ORIGIN}/does-not-exist-seo-audit`, 'GET');
if (missing.status !== 404) issues.push({ rule: 'soft-404', url: `${ORIGIN}/does-not-exist-seo-audit`, detail: String(missing.status) });
const robots = await (await fetchRaw(`${ORIGIN}/robots.txt`, 'GET')).text();
if (!robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) issues.push({ rule: 'robots-sitemap-missing', url: `${ORIGIN}/robots.txt`, detail: '' });
const llms = await fetchRaw(`${ORIGIN}/llms.txt`, 'GET');
if (llms.status !== 200) issues.push({ rule: 'llms-missing', url: `${ORIGIN}/llms.txt`, detail: String(llms.status) });
else {
  const links = [...new Set((await llms.text()).match(/https:\/\/[^\s)\]>]+/g) || [])].map(u => u.replace(/[.,:;]+$/, '')).filter(u => new URL(u).hostname.endsWith(host.replace(/^www\./, '')));
  await pool(links, 6, async link => {
    const r = await resolveUrl(link);
    if (r.status >= 400 || r.location) issues.push({ rule: 'llms-link', url: link, detail: `${r.status} ${r.location}` });
  });
}

if (asJson) console.log(JSON.stringify(issues, null, 1));
else {
  const byRule = {};
  for (const issue of issues) (byRule[issue.rule] ||= []).push(issue);
  console.log(`pages: ${pages.size}, sitemap: ${urls.length}, targets: ${targets.size}, issues: ${issues.length}`);
  for (const [rule, list] of Object.entries(byRule).sort((a, b) => b[1].length - a[1].length)) {
    console.log(`\n## ${rule}: ${list.length}`);
    for (const i of list.slice(0, 6)) console.log(`  ${i.url.replace(ORIGIN, '') || '/'} ${i.detail}`);
  }
}
