// Load the indexable pages of a built site, as listed in its sitemap.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createResolver } from './built-site.mjs';
import { parsePage, siteContext } from './rules.mjs';

export const ORIGIN = 'https://www.bedrijfsgeheugen.nl';

export async function loadBuiltSite(root = '.', origin = ORIGIN) {
  const resolve = createResolver(root, origin);
  const sitemap = await readFile(join(root, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim().replace(/&amp;/g, '&'));
  if (!urls.length) throw new Error('SEO_TECHNICAL_SITEMAP_EMPTY');
  const pages = new Map();
  const files = new Map();
  const missing = [];
  for (const url of urls) {
    const r = resolve(url);
    if (r.status !== 200 || r.location || !r.file) { missing.push({ rule: 'sitemap-url-not-200', url, detail: `${r.status} ${r.location || ''}` }); continue; }
    const html = await readFile(join(root, r.file), 'utf8');
    files.set(url, { file: join(root, r.file), html });
    pages.set(url, parsePage(html));
  }
  return { ...siteContext(origin, pages), resolve, files, missing };
}
