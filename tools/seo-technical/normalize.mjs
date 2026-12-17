// Last build writer for mechanical technical SEO on every sitemap page:
// links and structured data point at the final URL, English pages stay in
// English, social tags follow the canonical, images carry their size and each
// stylesheet is included once. Only the affected parts are rewritten.
// Usage: node tools/seo-technical/normalize.mjs [root]
import { readFileSync, existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'parse5';
import { canonicalsOf, isRepeatableStyle, metaByName, metaByProperty } from './rules.mjs';
import { loadBuiltSite, ORIGIN } from './site.mjs';
import { imageSize } from './image-size.mjs';

const PERMANENT = new Set([301, 308]);
// Attributes keep the aspect ratio for the browser; this zero-specificity rule
// stops them from changing the rendered size.
export const IMAGE_STYLE = '<style id="bg-img-dim">:where(img[data-bg-dim]){width:auto;height:auto}</style>';

const escapeAttr = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function elements(html) {
  const out = [];
  const visit = node => {
    if (node.tagName) out.push(node);
    for (const child of node.childNodes || []) visit(child);
    if (node.content) visit(node.content);
  };
  visit(parse(html, { sourceCodeLocationInfo: true }));
  return out;
}

/** An /en/ address without a translation redirects back to the Dutch page. */
function untranslated(url, final) {
  const path = value => new URL(value).pathname.replace(/\/$/, '');
  return url.pathname.startsWith('/en/') && path(url) === `/en${path(final)}`;
}

/** Final URL behind a permanent or untranslated-page redirect, or '' when the URL needs no change. */
function finalUrl(url, site) {
  const target = new URL(url);
  const hash = target.hash;
  target.hash = '';
  const r = site.resolve(target.href);
  if (!r.location || !r.final.startsWith(`${site.origin}/`)) return '';
  return PERMANENT.has(r.redirect) || untranslated(target, r.final) ? r.final + hash : '';
}

function rewriteHref(href, pageUrl, anchor, site) {
  if (!href || href.startsWith('#') || /^(mailto:|tel:|sms:|data:|javascript:)/i.test(href)) return '';
  let target;
  try { target = new URL(href, pageUrl); } catch { return ''; }
  if (target.origin !== site.origin) return '';
  let next = finalUrl(target.href, site) || target.href;
  const languageSwitch = 'hreflang' in anchor || 'data-bg-language-option' in anchor;
  if (site.locale(pageUrl) === 'en' && !languageSwitch) {
    const bare = new URL(next);
    const { search, hash } = bare;
    bare.search = ''; bare.hash = '';
    const twin = site.locale(bare.href) === 'nl' ? site.twin(bare.href) : '';
    if (twin) next = twin + search + hash;
  }
  if (next === target.href) return '';
  return /^https?:/i.test(href) ? next : next.slice(site.origin.length);
}

function missingLanguage(anchor, pageUrl, site) {
  if (site.twin(pageUrl) || anchor.hreflang === site.locale(pageUrl)) return false;
  try { return Boolean(site.resolve(new URL(anchor.href, pageUrl).href).location); } catch { return false; }
}

/** Earlier copies of a head stylesheet that appears again, byte for byte, further down. */
function repeatedStyles(html, nodes) {
  const last = new Map();
  const repeated = [];
  for (const node of nodes) {
    const stylesheet = node.tagName === 'style' || (node.tagName === 'link' && node.attrs.some(a => a.name === 'rel' && /stylesheet/i.test(a.value)));
    if (!stylesheet || node.parentNode?.tagName !== 'head' || !node.sourceCodeLocation) continue;
    const { startOffset, endOffset } = node.sourceCodeLocation;
    const source = html.slice(startOffset, endOffset);
    if (isRepeatableStyle(source)) continue;
    if (last.has(source)) repeated.push(last.get(source));
    last.set(source, [startOffset, html[endOffset] === '\n' ? endOffset + 1 : endOffset, '']);
  }
  return repeated;
}

export function normalizePage(html, pageUrl, site, root = '.') {
  const nodes = elements(html);
  const edits = repeatedStyles(html, nodes);
  const replaceAttr = (node, name, value) => {
    const at = node.sourceCodeLocation?.attrs?.[name];
    if (at) edits.push([at.startOffset, at.endOffset, `${name}="${escapeAttr(value)}"`]);
  };
  const removeAttr = (node, name) => {
    const at = node.sourceCodeLocation?.attrs?.[name];
    if (at) edits.push([at.startOffset - (html[at.startOffset - 1] === ' ' ? 1 : 0), at.endOffset, '']);
  };
  const attrs = node => Object.fromEntries((node.attrs || []).map(a => [a.name, a.value]));
  const metas = nodes.filter(n => n.tagName === 'meta').map(node => ({ node, a: attrs(node) }));
  const page = { metas: metas.map(m => m.a), links: nodes.filter(n => n.tagName === 'link').map(attrs) };
  const head = [];
  let sized = false;

  for (const node of nodes) {
    const a = attrs(node);
    if (node.tagName === 'a' && 'data-bg-language-option' in a && a.hreflang && missingLanguage(a, pageUrl, site)) {
      // No translation of this page exists: switch to that language's homepage.
      replaceAttr(node, 'href', a.hreflang === 'en' ? '/en/' : '/');
      removeAttr(node, 'hreflang');
    } else if (node.tagName === 'a') {
      const next = rewriteHref(a.href, pageUrl, a, site);
      if (next) replaceAttr(node, 'href', next);
    }
    if (node.tagName === 'script' && a.type === 'application/ld+json') {
      const text = node.childNodes?.[0];
      if (!text?.sourceCodeLocation) continue;
      const source = html.slice(text.sourceCodeLocation.startOffset, text.sourceCodeLocation.endOffset);
      const next = source.replace(/"(https:\/\/[^"\\\s]+)"/g, (all, url) => {
        if (!url.startsWith(`${site.origin}/`)) return all;
        const target = finalUrl(url, site);
        return target ? `"${target}"` : all;
      });
      if (next !== source) edits.push([text.sourceCodeLocation.startOffset, text.sourceCodeLocation.endOffset, next]);
    }
    if (node.tagName === 'img' && a.src && !(a.width && a.height)) {
      let src;
      try { src = new URL(a.src, pageUrl); } catch { continue; }
      if (src.origin !== site.origin) continue;
      const file = join(root, decodeURIComponent(src.pathname));
      const size = existsSync(file) ? imageSize(readFileSync(file)) : null;
      if (!size) continue;
      const width = a.width || Math.round(a.height ? size.width * a.height / size.height : size.width);
      const height = a.height || Math.round(a.width ? size.height * a.width / size.width : size.height);
      const tag = node.sourceCodeLocation.startTag || node.sourceCodeLocation;
      const end = tag.endOffset - (html[tag.endOffset - 2] === '/' ? 2 : 1);
      const added = [!a.width && `width="${width}"`, !a.height && `height="${height}"`, !a.width && !a.height && 'data-bg-dim'].filter(Boolean);
      edits.push([end, end, ` ${added.join(' ')}`]);
      sized ||= !a.width && !a.height;
    }
  }

  for (const { node, a } of metas) {
    const name = (a.property || a.name || '').toLowerCase();
    if ((name !== 'og:image' && name !== 'twitter:image') || !a.content?.startsWith(`${site.origin}/`)) continue;
    const next = finalUrl(a.content, site);
    if (next) replaceAttr(node, 'content', next);
  }

  const canonical = canonicalsOf(page)[0];
  if (canonical) {
    const wanted = {
      'og:type': 'website',
      'og:url': canonical,
      'og:title': nodes.find(n => n.tagName === 'title' && n.parentNode?.tagName === 'head')?.childNodes?.[0]?.value?.trim() || '',
      'og:description': metaByName(page, 'description')[0]?.content || '',
      'og:image': `${site.origin}/assets/merk/banner-instagram-tegel.jpg`,
    };
    for (const [property, value] of Object.entries(wanted)) {
      if (!value) continue;
      const found = metas.find(m => (m.a.property || '').toLowerCase() === property);
      if (!found) head.push(`<meta property="${property}" content="${escapeAttr(value)}">`);
      else if (!found.a.content || (property === 'og:url' && found.a.content !== value)) replaceAttr(found.node, 'content', value);
    }
    if (!metaByName(page, 'twitter:card').length && !metaByProperty(page, 'twitter:card').length) head.push('<meta name="twitter:card" content="summary_large_image">');
  }
  if (sized && !html.includes('id="bg-img-dim"')) head.push(IMAGE_STYLE);
  const headEnd = nodes.find(n => n.tagName === 'head')?.sourceCodeLocation?.endTag?.startOffset;
  if (head.length && headEnd !== undefined) edits.push([headEnd, headEnd, head.join('\n') + '\n']);

  let out = html;
  for (const [start, end, value] of edits.sort((a, b) => b[0] - a[0])) out = out.slice(0, start) + value + out.slice(end);
  return out;
}

export async function normalizeSite(root = '.', origin = ORIGIN) {
  const site = await loadBuiltSite(root, origin);
  let changed = 0;
  for (const [url, { file, html }] of site.files) {
    const next = normalizePage(html, url, site, root);
    if (next !== html) { await writeFile(file, next, 'utf8'); changed++; }
  }
  return { pages: site.files.size, changed };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  console.log('SEO_TECHNICAL_NORMALIZE', JSON.stringify(await normalizeSite(process.argv[2] || '.')));
}
