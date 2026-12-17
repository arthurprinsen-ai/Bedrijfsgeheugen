// Technical SEO rules, shared by the live audit and the build gate.
// Pure functions over parsed HTML: no network or file system access here.
import { parse } from 'parse5';

export function parsePage(html) {
  const page = { lang: '', titles: [], metas: [], links: [], anchors: [], ids: new Set(), h: [], images: [], jsonLd: [], assets: [], headStyles: [] };
  const textOf = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(textOf).join('');
  const visit = (node, inHead, inSvg) => {
    const tag = node.tagName;
    if (tag) {
      const a = Object.fromEntries((node.attrs || []).map(x => [x.name, x.value]));
      if (a.id) page.ids.add(a.id);
      if (tag === 'a' && a.name) page.ids.add(a.name);
      if (tag === 'html') page.lang = a.lang || '';
      if (tag === 'head') inHead = true;
      if (tag === 'svg') inSvg = true;
      if (tag === 'title' && inHead && !inSvg) page.titles.push(textOf(node).trim());
      if (tag === 'meta') page.metas.push(a);
      if (node.parentNode?.tagName === 'head' && (tag === 'style' || (tag === 'link' && /stylesheet/i.test(a.rel || '')))) {
        page.headStyles.push({ key: JSON.stringify([tag, a, textOf(node)]), label: a.id || a.href || textOf(node).trim().slice(0, 40), css: textOf(node) });
      }
      if (tag === 'link') page.links.push(a);
      if (tag === 'script') {
        if (a.type === 'application/ld+json') page.jsonLd.push(textOf(node));
        if (a.src) page.assets.push(a.src);
      }
      if (tag === 'link' && /stylesheet|icon|preload|manifest/i.test(a.rel || '') && a.href) page.assets.push(a.href);
      if (tag === 'img') { page.images.push(a); if (a.src) page.assets.push(a.src); }
      if (tag === 'a' && !inSvg) {
        const label = [textOf(node), a['aria-label'] || '', a.title || '', ...(node.childNodes || []).filter(c => c.tagName === 'img').map(c => c.attrs.find(x => x.name === 'alt')?.value || '')].join('').trim();
        page.anchors.push({ ...a, label });
      }
      if (/^h[1-6]$/.test(tag)) page.h.push({ level: Number(tag[1]), text: textOf(node).replace(/\s+/g, ' ').trim() });
    }
    for (const child of node.childNodes || []) visit(child, inHead, inSvg);
    if (node.content) for (const child of node.content.childNodes || []) visit(child, inHead, inSvg);
  };
  visit(parse(html), false, false);
  return page;
}

export const metaByName = (page, name) => page.metas.filter(m => (m.name || '').toLowerCase() === name);
export const metaByProperty = (page, property) => page.metas.filter(m => (m.property || '').toLowerCase() === property);
export const canonicalsOf = page => page.links.filter(l => (l.rel || '').toLowerCase() === 'canonical').map(l => l.href || '');
export const alternatesOf = page => page.links.filter(l => (l.rel || '').toLowerCase() === 'alternate' && l.hreflang).map(l => ({ lang: l.hreflang, href: l.href || '' }));
export const isNoindex = page => metaByName(page, 'robots').some(m => /noindex/i.test(m.content || ''));
export const socialImagesOf = page => [...metaByProperty(page, 'og:image'), ...metaByProperty(page, 'twitter:image'), ...metaByName(page, 'twitter:image')].map(m => m.content).filter(Boolean);
// Dropping an earlier copy of an identical stylesheet never changes the cascade,
// except for @layer, whose order is set by the first appearance.
export const isRepeatableStyle = css => css.includes('@layer');

const jsonLdUrls = value => {
  const out = [];
  const walk = v => {
    if (typeof v === 'string') { if (/^https?:\/\//.test(v)) out.push(v); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== '@context') walk(x);
  };
  walk(value);
  return out;
};

/**
 * Audit one indexable page. `ctx` holds what is only known site-wide:
 * { origin, locale(url), twin(url), pages: Map(url -> parsed), resolve(url) -> {status, location, final} }
 */
export function auditPage(url, page, ctx) {
  const issues = [];
  const add = (rule, detail = '') => issues.push({ rule, url, detail });
  const { origin } = ctx;
  const host = new URL(origin).hostname;
  const bareHost = host.replace(/^www\./, '');
  const locale = ctx.locale(url);

  if ((page.lang || '').slice(0, 2).toLowerCase() !== locale) add('html-lang', page.lang || 'missing');
  if (page.titles.length !== 1) add('title-count', String(page.titles.length));
  const title = page.titles[0] || '';
  if (!title) add('title-missing'); else if (title.length > 60) add('title-long', String(title.length));
  const descriptions = metaByName(page, 'description');
  if (descriptions.length !== 1) add('description-count', String(descriptions.length));
  const desc = descriptions[0]?.content || '';
  if (desc && (desc.length > 160 || desc.length < 70)) add('description-length', String(desc.length));
  if (metaByName(page, 'robots').length > 1) add('robots-count', String(metaByName(page, 'robots').length));
  if (!metaByName(page, 'viewport').length) add('viewport-missing');
  if (!page.metas.some(m => m.charset)) add('charset-missing');

  const canonicals = canonicalsOf(page);
  if (canonicals.length !== 1) add('canonical-count', String(canonicals.length));
  else if (canonicals[0] !== url) add('canonical-mismatch', canonicals[0]);

  const alternates = alternatesOf(page);
  const twin = ctx.twin(url);
  if (twin) {
    const byLang = new Map();
    for (const a of alternates) { if (byLang.has(a.lang)) add('hreflang-duplicate', a.lang); byLang.set(a.lang, a.href); }
    for (const lang of ['nl', 'en', 'x-default']) if (!byLang.has(lang)) add('hreflang-missing', lang);
    if (byLang.get(locale) && byLang.get(locale) !== url) add('hreflang-self', byLang.get(locale));
    const other = locale === 'nl' ? 'en' : 'nl';
    if (byLang.get(other) && byLang.get(other) !== twin) add('hreflang-twin', byLang.get(other));
    if (byLang.get('x-default') && byLang.get('x-default') !== byLang.get('nl')) add('hreflang-x-default', byLang.get('x-default'));
  } else if (alternates.some(a => a.href !== url)) add('hreflang-without-twin', alternates.map(a => a.href).join(' '));
  for (const a of alternates) {
    if (!ctx.pages.has(a.href)) add('hreflang-target-not-indexable', a.href);
    else if (a.href !== url && !alternatesOf(ctx.pages.get(a.href)).some(b => b.href === url)) add('hreflang-not-reciprocal', a.href);
  }

  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
    const found = metaByProperty(page, p);
    if (!found.length || !found[0].content) add('og-missing', p);
    else if (found.length > 1 && p !== 'og:image') add('og-duplicate', p);
  }
  const ogUrl = metaByProperty(page, 'og:url')[0]?.content;
  if (ogUrl && ogUrl !== url) add('og-url-mismatch', ogUrl);
  const ogImage = metaByProperty(page, 'og:image')[0]?.content;
  if (ogImage && !/^https:\/\//.test(ogImage)) add('og-image-relative', ogImage);
  if (!metaByName(page, 'twitter:card').length) add('twitter-card-missing');
  for (const image of new Set(socialImagesOf(page))) {
    let target;
    try { target = new URL(image, url); } catch { continue; }
    if (target.hostname !== host) continue;
    const r = ctx.resolve(target.href);
    if (r && r.status >= 400) add('social-image-broken', image);
    else if (r && r.location) add('social-image-redirects', `${image} -> ${r.location}`);
  }
  const styles = new Set();
  for (const style of page.headStyles) {
    if (styles.has(style.key) && !isRepeatableStyle(style.css)) add('style-duplicate', style.label);
    styles.add(style.key);
  }

  const h1 = page.h.filter(h => h.level === 1);
  if (h1.length !== 1) add('h1-count', String(h1.length));
  if (page.h.some(h => !h.text)) add('heading-empty', `h${page.h.find(h => !h.text).level}`);
  for (const img of page.images) {
    if (img.alt === undefined) add('img-alt-missing', img.src || '');
    if (!img.width || !img.height) add('img-dimensions-missing', img.src || '');
  }

  for (const raw of page.jsonLd) {
    let data;
    try { data = JSON.parse(raw); } catch { add('jsonld-invalid'); continue; }
    for (const u of jsonLdUrls(data)) {
      const target = new URL(u);
      if (target.hostname !== host && target.hostname !== bareHost) continue;
      if (target.protocol !== 'https:' || target.hostname !== host) { add('jsonld-url-not-canonical-host', u); continue; }
      target.hash = '';
      const r = ctx.resolve(target.href);
      if (r && r.status >= 400) add('jsonld-url-broken', u);
      else if (r && r.location) add('jsonld-url-redirects', u);
    }
  }

  for (const a of page.anchors) {
    const href = a.href;
    if (href === undefined) continue;
    if (href.trim() === '' || href === '#') { add('link-empty-href', a.label.slice(0, 60)); continue; }
    if (/^(mailto:|tel:|sms:|data:)/i.test(href)) continue;
    if (/^javascript:/i.test(href)) { add('link-javascript-href', a.label.slice(0, 60)); continue; }
    let target;
    try { target = new URL(href, url); } catch { add('link-malformed', href); continue; }
    if (!a.label) add('link-without-text', href);
    if (a.target === '_blank' && !/noopener|noreferrer/i.test(a.rel || '')) add('link-blank-without-noopener', href);
    if (target.hostname !== host && target.hostname !== bareHost) continue;
    if (target.protocol !== 'https:' || target.hostname !== host) { add('link-not-canonical-host', href); continue; }
    const hash = decodeURIComponent(target.hash.slice(1));
    target.hash = '';
    const r = ctx.resolve(target.href);
    if (r && r.status >= 400) { add('link-broken', href); continue; }
    if (r && r.location) add('link-redirects', `${href} -> ${r.location}`);
    const targetPage = ctx.pages.get(r?.final || target.href);
    if (hash && targetPage && !targetPage.ids.has(hash) && hash !== 'top' && !hash.includes('=')) add('link-anchor-missing', href);
    if (locale === 'en' && !a.hreflang && a['data-bg-language-option'] === undefined) {
      const bare = target.href.split('?')[0];
      if (ctx.locale(bare) === 'nl' && ctx.twin(bare)) add('link-locale-leak', href);
    }
  }

  for (const asset of page.assets) {
    if (/^data:/i.test(asset)) continue;
    let target;
    try { target = new URL(asset, url); } catch { add('asset-malformed', asset); continue; }
    if (target.protocol === 'http:') add('asset-insecure', asset);
    if (target.hostname !== host) continue;
    target.hash = '';
    const r = ctx.resolve(target.href);
    if (r && r.status >= 400) add('asset-broken', asset);
  }
  return issues;
}

/** Language helpers: Dutch lives on the bare route, English on /en/*. */
export function siteContext(origin, pages) {
  const en = `${origin}/en`;
  const locale = url => url === en || url.startsWith(`${en}/`) ? 'en' : 'nl';
  const twin = url => {
    let other;
    if (url === `${origin}/`) other = `${en}/`;
    else if (url === `${en}/` || url === en) other = `${origin}/`;
    else other = locale(url) === 'en' ? origin + url.slice(en.length) : en + url.slice(origin.length);
    return pages.has(other) ? other : '';
  };
  return { origin, pages, locale, twin };
}

/** Cross-page rules: duplicates within a language and pages nothing links to. */
export function auditSite(pages, ctx) {
  const issues = [];
  for (const [rule, pick] of [
    ['duplicate-title', p => p.titles[0]],
    ['duplicate-description', p => metaByName(p, 'description')[0]?.content],
  ]) {
    const seen = new Map();
    for (const [url, p] of pages) {
      const value = pick(p);
      if (!value) continue;
      const key = `${ctx.locale(url)}|${value}`;
      if (seen.has(key)) issues.push({ rule, url, detail: seen.get(key) });
      else seen.set(key, url);
    }
  }
  const linked = new Set();
  for (const [url, p] of pages) for (const a of p.anchors) {
    if (!a.href) continue;
    try { const t = new URL(a.href, url); t.hash = ''; t.search = ''; const to = ctx.resolve(t.href)?.final || t.href; if (to !== url) linked.add(to); } catch {}
  }
  for (const url of pages.keys()) if (!linked.has(url) && url !== `${ctx.origin}/`) issues.push({ rule: 'orphan-page', url, detail: '' });
  return issues;
}
