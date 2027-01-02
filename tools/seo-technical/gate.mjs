// Technical SEO gate over the built site.
// Usage: node tools/seo-technical/gate.mjs [root] [--strict] [--json out.json]
// Structural errors fail the run. Daily blog articles and text-length advice
// only warn, so the gate never stops the blog publisher.
import { writeFile,readFile } from 'node:fs/promises';
import {join} from 'node:path';
import {normalizeCustomerHtml,isPublicWebsitePath} from '../site-shell/customer-language-html.mjs';
import { auditPage, auditSite, isNoindex } from './rules.mjs';
import { loadBuiltSite, ORIGIN } from './site.mjs';

export const ADVISORY_RULES = new Set(['title-long', 'description-length', 'duplicate-title', 'duplicate-description']);

export const isBlocking = issue => issue.rule==='customer-language' || !ADVISORY_RULES.has(issue.rule) && !/\/(en\/)?blog\/[^/]+/.test(new URL(issue.url).pathname);

export async function auditBuiltSite(root = '.', origin = ORIGIN) {
  const site = await loadBuiltSite(root, origin);
  const issues = [...site.missing];
  for (const [url, page] of site.pages) {
    if (isNoindex(page)) issues.push({ rule: 'sitemap-url-noindex', url, detail: 'meta' });
    issues.push(...auditPage(url, page, site));
  }
  issues.push(...auditSite(site.pages, site));
  // Enforce the single customer-language policy on final sitemap pages and
  // the existing public CMS route inventory (including non-indexed pages).
  const checked=new Set();
  const verify=(html,url,route,locale)=>{
    if(checked.has(url))return;checked.add(url);
    if(normalizeCustomerHtml(html,locale,route)!==html)issues.push({rule:'customer-language',url,detail:'Internal product label remains in customer-facing text or metadata'});
  };
  for(const [url,{file,html}] of site.files){const route=new URL(url).pathname;if(isPublicWebsitePath(route.slice(1)))verify(html,url,route,site.locale(url));}
  let inventory;
  try{inventory=JSON.parse(await readFile(join(root,'site','cms-inventory.json'),'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  for(const {file,route} of inventory?.pages||[]){
    if(!isPublicWebsitePath(file))continue;
    const url=new URL(route,origin).href;
    if(checked.has(url))continue;
    verify(await readFile(join(root,file),'utf8'),url,route,file.startsWith('en/')?'en':'nl');
  }
  return { pages: site.pages, issues };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  const args = process.argv.slice(2);
  const jsonAt = args.indexOf('--json');
  const jsonOut = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : '';
  const strict = args.includes('--strict');
  const root = args.find(a => !a.startsWith('--')) || '.';
  const { pages, issues } = await auditBuiltSite(root);
  const blocking = issues.filter(i => strict || isBlocking(i));
  const byRule = {};
  for (const issue of issues) (byRule[issue.rule] ||= []).push(issue);
  console.log(`SEO_TECHNICAL_GATE pages=${pages.size} issues=${issues.length} blocking=${blocking.length}`);
  for (const [rule, list] of Object.entries(byRule).sort((a, b) => b[1].length - a[1].length)) {
    console.log(`## ${rule}: ${list.length}`);
    for (const i of list.slice(0, 8)) console.log(`  ${i.url.replace(ORIGIN, '') || '/'} ${i.detail}`);
  }
  if (jsonOut) await writeFile(jsonOut, JSON.stringify(issues, null, 1));
  if (blocking.length) process.exitCode = 1;
}
