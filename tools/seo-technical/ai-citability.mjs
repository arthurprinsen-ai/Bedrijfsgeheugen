// Read-only AI-citability report for the blog articles of a built site.
// Usage: node tools/seo-technical/ai-citability.mjs [root] [--json]
//
// Why: independent research on 310 Dutch SME sites (aioclicks.com, Sep-Oct 2026) found
// that 41% show no readable date and only 3 of 354 pages link a claim to an independent
// source. AI answers cite pages that state who wrote them, when, and on what source.
// This report measures those four signals on our own articles. It is advisory: it never
// fails a build, never edits a page and is not part of SEO_TECHNICAL_GATE.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const SIGNALS = ['json_ld_dates', 'visible_date', 'time_element', 'person_author', 'external_source_link'];

const OWN_HOSTS = /(^|\.)(bedrijfsgeheugen\.nl|calendly\.com|linkedin\.com|instagram\.com|schema\.org|w3\.org)$/i;
const NL_DATE = /\b\d{1,2}\s+(januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december)\s+\d{4}\b/i;
// The daily publishers write dd-mm-yyyy in .artikelmeta; the first report (2026-12-30) missed it and overcounted the gap.
const NUMERIC_DATE = /\b(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}-\d{2}-\d{2})\b/;
const TIME_ELEMENT = /<time[^>]*\sdatetime=/i;

function jsonLdBlocks(html) {
  const blocks = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { blocks.push(JSON.parse(m[1])); } catch { /* invalid JSON-LD is reported by audit.mjs, not here */ }
  }
  return blocks.flatMap(b => (Array.isArray(b) ? b : b['@graph'] ? [b, ...b['@graph']] : [b]));
}

const visibleText = main => main.replace(/<[^>]+>/g, ' ');
// A numeric date only counts inside the article meta line, so a version number or price elsewhere is not read as a date.
const meta = main => visibleText((main.match(/class=["']artikelmeta["'][^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '');

const typesOf = node => [].concat(node?.['@type'] ?? []);

export function assessArticle(html) {
  const nodes = jsonLdBlocks(html);
  const article = nodes.find(n => typesOf(n).some(t => /^(BlogPosting|Article|NewsArticle)$/.test(t)));
  if (!article) return null;
  const main = (html.match(/<main[\s\S]*?<\/main>/i) || [html])[0];
  const external = [...main.matchAll(/<a\s[^>]*href=["'](https?:\/\/[^"']+)["']/gi)]
    .map(m => { try { return new URL(m[1]).hostname; } catch { return ''; } })
    .filter(h => h && !OWN_HOSTS.test(h));
  const author = [].concat(article.author ?? []);
  return {
    json_ld_dates: Boolean(article.datePublished && article.dateModified),
    visible_date: TIME_ELEMENT.test(main) || visibleText(main).match(NL_DATE) !== null || meta(main).match(NUMERIC_DATE) !== null,
    time_element: TIME_ELEMENT.test(main),
    person_author: author.some(a => typesOf(a).includes('Person') && Boolean(a.name)),
    external_source_link: external.length > 0,
  };
}

export async function reportBlog(root = '.') {
  const dir = join(root, 'blog');
  const slugs = (await readdir(dir, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name).sort();
  const rows = [];
  for (const slug of slugs) {
    let html;
    try { html = await readFile(join(dir, slug, 'index.html'), 'utf8'); } catch { continue; }
    const result = assessArticle(html);
    if (result) rows.push({ slug, ...result });
  }
  const totals = Object.fromEntries(SIGNALS.map(s => [s, rows.filter(r => r[s]).length]));
  return { articles: rows.length, totals, missing: Object.fromEntries(SIGNALS.map(s => [s, rows.filter(r => !r[s]).map(r => r.slug)])) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const root = args.find(a => !a.startsWith('--')) || '.';
  const report = await reportBlog(root);
  if (asJson) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`AI_CITABILITY articles=${report.articles} (advisory, not a gate)`);
    for (const s of SIGNALS) console.log(`  ${s}: ${report.totals[s]}/${report.articles}`);
  }
}
