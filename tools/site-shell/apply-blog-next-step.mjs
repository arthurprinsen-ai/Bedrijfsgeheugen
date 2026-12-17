import { readFile, writeFile, glob } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

/* Readers arriving from search land on a blog and, on a phone, only met a next step
 * after thousands of pixels. This build step adds one calm block right after the
 * article intro. It runs before localized-routes so the English pages get it too. */
export const MARKER = 'data-bg-blog-next-step';

const STYLE = `<style id="bg-blog-next-step-style">.artikel .bg-next{margin:1.6rem 0;padding:1.1rem 1.25rem;border:1px solid #DCDFE6;border-radius:16px;background:#fff}.artikel .bg-next p{margin:0 0 .8rem}.artikel .bg-next div{display:flex;flex-wrap:wrap;gap:.5rem 1.1rem;align-items:center}.artikel .bg-next a{display:inline-flex;align-items:center;min-height:44px;font-weight:700}.artikel .bg-next a.bg-next-primary{padding:.5rem 1.1rem;border-radius:10px;background:#2742D6;color:#fff;text-decoration:none}</style>`;

export const BLOCK = `<aside class="bg-next" ${MARKER}="v1">
<p><strong>Wil je weten waar het bij jullie vastloopt?</strong> In een gratis gesprek van 30 minuten kijken we mee naar één proces dat nu tijd of geld kost.</p>
<div><a class="bg-next-primary" data-bg-primary-cta href="/frisse-blik">Plan gratis een Frisse Blik</a><a href="/zelfscan">Of doe eerst de gratis zelfscan</a></div>
</aside>
`;

export function withNextStep(input) {
  const html = String(input);
  if (html.includes(MARKER)) return html;
  const start = html.search(/<article\b[^>]*class="artikel"[^>]*>/i);
  if (start < 0 || !/<\/head>/i.test(html)) return html;
  const end = html.indexOf('</article>', start);
  const heading = html.indexOf('<h2', start);
  if (heading < 0 || end < 0 || heading > end) return html;
  return (html.slice(0, heading) + BLOCK + html.slice(heading))
    .replace(/<\/head>/i, `${STYLE}\n</head>`);
}

export async function applyBlogNextStep() {
  let changed = 0;
  for await (const path of glob('blog/*/index.html')) {
    const before = await readFile(path, 'utf8');
    const after = withNextStep(before);
    if (after !== before) { await writeFile(path, after); changed++; }
  }
  if (!changed) throw new Error('blog next step: no blog article received the next-step block');
  console.log(`Blog next step: added to ${changed} articles`);
  return changed;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await applyBlogNextStep();
