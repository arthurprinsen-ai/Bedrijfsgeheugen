// Live technical SEO audit (Ahrefs-style site audit) of the production site.
// Read-only: fetches sitemap.xml and every URL in it, plus internal link targets.
// Usage: node tools/content-growth/live-seo-audit.mjs [origin]
import { metaContent, decodeEntities } from './seo-meta-parse.mjs';
const ORIGIN = (process.argv[2] || 'https://www.bedrijfsgeheugen.nl').replace(/\/$/, '');
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; BG-SEO-Audit/1.0)' };

async function get(url, method = 'GET') {
  const t = Date.now();
  try {
    const r = await fetch(url, { method, headers: UA, redirect: 'follow', signal: AbortSignal.timeout(25000) });
    return { status: r.status, url: r.url, type: r.headers.get('content-type') || '', body: method === 'GET' ? await r.text() : '', ms: Date.now() - t };
  } catch (e) { return { status: 0, url, type: '', body: '', ms: Date.now() - t, error: String(e.message || e) }; }
}
async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}
const all = (s, re) => [...s.matchAll(re)].map(m => m[1]);
// Plain scanners instead of regex tag stripping: this tool only measures, it never sanitizes.
function dropBlocks(html, tags) {
  let out = ''; let i = 0; const low = html.toLowerCase();
  while (i < html.length) {
    let next = -1; let tag = '';
    for (const t of tags) { const k = low.indexOf(`<${t}`, i); if (k !== -1 && (next === -1 || k < next)) { next = k; tag = t; } }
    if (next === -1) { out += html.slice(i); break; }
    out += html.slice(i, next);
    const end = low.indexOf(`</${tag}`, next);
    if (end === -1) break;
    const close = low.indexOf('>', end);
    i = close === -1 ? html.length : close + 1;
  }
  return out;
}
function stripTags(html) {
  let out = ''; let inTag = false;
  for (const ch of html) { if (ch === '<') { inTag = true; out += ' '; } else if (ch === '>') inTag = false; else if (!inTag) out += ch; }
  return out;
}
const text = h => stripTags(dropBlocks(h, ['script', 'style', 'noscript']));

const sm = await get(`${ORIGIN}/sitemap.xml`);
const urls = all(sm.body, /<loc>([^<]+)<\/loc>/g);
const urlSet = new Set(urls.map(u => u.replace(/\/$/, '')));
const enTwin = u => u.replace(/\/$/, '').replace(ORIGIN, ORIGIN + '/en');
const pages = await pool(urls, 8, async u => {
  const r = await get(u);
  const h = r.body; const p = { url: u, status: r.status, final: r.url, ms: r.ms };
  if (r.status !== 200 || !/html/.test(r.type)) return p;
  const head = dropBlocks(h, ['script', 'style', 'svg']);
  p.title = decodeEntities((head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1]).trim();
  const md = head.match(/<meta[^>]+name=["']description["'][^>]*>/i);
  p.desc = md ? metaContent(md[0]) : '';
  p.canonical = (head.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)/i) || [, ''])[1];
  p.noindex = /<meta[^>]+name=["']robots["'][^>]*noindex/i.test(head);
  p.h1 = all(head, /<h1[^>]*>([\s\S]*?)<\/h1>/gi).map(x => stripTags(x).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim());
  p.hreflang = all(head, /<link[^>]+hreflang=["']([^"']+)/gi);
  p.ogImage = /property=["']og:image["']/i.test(head);
  p.ld = all(h, /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi).map(x => { try { JSON.parse(x); return 1; } catch { return 0; } });
  const imgs = h.match(/<img\b[^>]*>/gi) || [];
  p.imgNoAlt = imgs.filter(i => !/\balt=/i.test(i)).length;
  p.imgNoDim = imgs.filter(i => !(/\bwidth=/i.test(i) && /\bheight=/i.test(i))).length;
  p.words = (text(h).match(/\w+/g) || []).length;
  p.links = all(h, /<a\b[^>]*href=["']([^"']+)/gi);
  return p;
});
const ok = pages.filter(p => p.status === 200 && p.title !== undefined);
const set = new Set(urls.map(u => u.replace(/\/$/, '')));
const targets = new Set();
for (const p of ok) for (const l of p.links) {
  if (/^(mailto:|tel:|javascript:|#)/.test(l)) continue;
  let u; try { u = new URL(l.replace(/&amp;/g, '&'), p.url); u.hash = ''; } catch { continue; }
  if (u.origin === ORIGIN && !set.has(u.href.replace(/\/$/, ''))) targets.add(u.href);
}
const checked = await pool([...targets], 8, async u => { let r = await get(u, 'HEAD'); if (r.status >= 400 || r.status === 0) r = await get(u); return { u, status: r.status }; });
const broken = checked.filter(c => c.status !== 200);
const brokenFrom = {};
for (const p of ok) for (const l of p.links) { try { const u = new URL(l.replace(/&amp;/g, '&'), p.url); u.hash = ''; if (broken.some(b => b.u === u.href)) (brokenFrom[u.href] ||= new Set()).add(p.url); } catch {} }

const dup = (arr, k) => { const m = new Map(); for (const p of arr) { const v = k(p); if (v) m.set(v, [...(m.get(v) || []), p.url]); } return [...m].filter(([, v]) => v.length > 1); };
const rep = {
  origin: ORIGIN, sitemapUrls: urls.length, htmlPages: ok.length,
  notOk: pages.filter(p => p.status !== 200 || p.final !== p.url).map(p => ({ url: p.url, status: p.status, final: p.final })),
  titleTooLong: ok.filter(p => p.title.length > 60).map(p => p.url),
  descTooLong: ok.filter(p => p.desc.length > 160).map(p => p.url),
  descTooShort: ok.filter(p => p.desc.length > 0 && p.desc.length < 70).map(p => p.url),
  missingDesc: ok.filter(p => !p.desc).map(p => p.url),
  noindex: ok.filter(p => p.noindex).map(p => p.url),
  canonicalMismatch: ok.filter(p => p.canonical && p.canonical.replace(/\/$/, '') !== p.url.replace(/\/$/, '')).map(p => p.url),
  h1NotOne: ok.filter(p => p.h1.length !== 1).map(p => p.url),
  duplicateTitles: dup(ok, p => p.title), duplicateDescriptions: dup(ok, p => p.desc), duplicateH1: dup(ok, p => p.h1[0]),
  // Hreflang is only expected where a language twin exists; Dutch-only pages without an /en peer are fine.
  noHreflang: ok.filter(p => !p.hreflang.length && (p.url.includes('/en/') || p.url.endsWith('/en') || urlSet.has(enTwin(p.url)))).map(p => p.url),
  noOgImage: ok.filter(p => !p.ogImage).map(p => p.url),
  badJsonLd: ok.filter(p => p.ld.includes(0)).map(p => p.url),
  imagesWithoutAlt: ok.filter(p => p.imgNoAlt).map(p => p.url),
  thin: ok.filter(p => p.words < 300).map(p => p.url),
  slow: ok.filter(p => p.ms > 1500).map(p => p.url),
  brokenInternalLinks: broken.map(b => ({ target: b.u, status: b.status, from: [...(brokenFrom[b.u] || [])].slice(0, 3) })),
};
for (const [k, v] of Object.entries(rep)) if (Array.isArray(v)) console.log(`${k}: ${v.length}`);
console.log(JSON.stringify(rep, null, 1));
