// IndexNow: tells Bing (and through it Copilot and other AI search) which pages changed, right after a release.
// Google does not use IndexNow. The key file is public by design: https://www.bedrijfsgeheugen.nl/<key>.txt
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export const HOST = 'www.bedrijfsgeheugen.nl';
export const KEY = 'c4992f24fac387ae697dde75dc63b4d1';
export const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
export const ENDPOINT = 'https://api.indexnow.org/indexnow';
export const MAX_URLS = 200;

export function sitemapUrls(xml) {
  return [...String(xml).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

// A changed html file maps to its public URL; only URLs that are in the sitemap are ever submitted.
export function urlsForChangedPaths(changedPaths, sitemap) {
  const allowed = new Set(sitemap);
  const out = new Set();
  for (const p of changedPaths) {
    if (!p.endsWith('.html') || p.startsWith('.') || p.includes('node_modules')) continue;
    let route = '/' + p.replace(/index\.html$/, '').replace(/\.html$/, '');
    if (route === '/index') route = '/';
    for (const candidate of [route, route.endsWith('/') ? route : route + '/']) {
      const url = `https://${HOST}${candidate}`;
      if (allowed.has(url)) out.add(url);
    }
  }
  return [...out].slice(0, MAX_URLS);
}

// Rebuilds a URL from a fixed character set, so nothing read from a file reaches the request as-is.
// Anything outside the set (or a foreign host) is dropped instead of being repaired.
const SAFE_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_./';
export function safeUrl(candidate) {
  const prefix = `https://${HOST}`;
  const text = String(candidate);
  if (!text.startsWith(prefix + '/')) return null;
  const path = text.slice(prefix.length);
  if (path.length > 200 || path.includes('..') || path.includes('//')) return null;
  let rebuilt = '';
  for (const ch of path) {
    const at = SAFE_CHARS.indexOf(ch);
    if (at < 0) return null;
    rebuilt += SAFE_CHARS[at];
  }
  return prefix + rebuilt;
}

export function buildPayload(urlList) {
  const urls = [...new Set(urlList.map(safeUrl).filter(Boolean))].slice(0, MAX_URLS);
  return { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: urls };
}

async function main() {
  const all = process.argv.includes('--all');
  const dry = process.argv.includes('--dry-run');
  const sitemap = sitemapUrls(readFileSync('sitemap.xml', 'utf8'));
  let urls;
  if (all) urls = sitemap.slice(0, MAX_URLS);
  else {
    const changed = execFileSync('git', ['diff', '--name-only', 'HEAD^...HEAD'], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
    urls = urlsForChangedPaths(changed, sitemap);
  }
  if (!urls.length) { console.log('INDEXNOW_NOTHING_TO_SUBMIT'); return; }
  const payload = buildPayload(urls);
  if (!payload.urlList.length) { console.log('INDEXNOW_NOTHING_TO_SUBMIT'); return; }
  if (dry) { console.log(JSON.stringify(payload)); return; }
  const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload) });
  console.log(`INDEXNOW_STATUS ${res.status} urls=${payload.urlList.length}`);
  // 200 accepted, 202 accepted pending key validation; anything else is a real failure.
  if (![200, 202].includes(res.status)) { process.exitCode = 1; }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
