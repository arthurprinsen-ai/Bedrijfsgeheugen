import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assessArticle, reportBlog, SIGNALS } from '../tools/seo-technical/ai-citability.mjs';

const ld = (extra = {}) => `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: 'H',
  datePublished: '2026-08-09', dateModified: '2026-08-09',
  author: { '@type': 'Person', name: 'Arthur Prinsen' }, ...extra })}</script>`;
const page = (body, extra) => `<html><head>${ld(extra)}</head><body><main><h1>H</h1>${body}</main></body></html>`;

test('a complete article passes all four signals', () => {
  const r = assessArticle(page('<time datetime="2026-08-09">9 augustus 2026</time><a href="https://www.cbs.nl/x">CBS</a>'));
  assert.deepEqual(r, { json_ld_dates: true, visible_date: true, time_element: true, person_author: true, external_source_link: true });
});

test('own, social and scheduling links are not independent sources', () => {
  const r = assessArticle(page('<a href="https://www.bedrijfsgeheugen.nl/x">a</a><a href="https://calendly.com/x">b</a><a href="https://www.linkedin.com/x">c</a>'));
  assert.equal(r.external_source_link, false);
});

test('a Dutch written date counts as visible, JSON-LD alone does not', () => {
  assert.equal(assessArticle(page('<p>Bijgewerkt op 9 augustus 2026</p>')).visible_date, true);
  assert.equal(assessArticle(page('<p>Geen datum</p>')).visible_date, false);
});

test('a numeric date in the article meta line is visible but not machine-readable; elsewhere it is not a date', () => {
  const r = assessArticle(page('<div class="artikelmeta"><span>17-12-2026</span> · <span>Arthur Prinsen</span></div>'));
  assert.equal(r.visible_date, true);
  assert.equal(r.time_element, false);
  assert.equal(assessArticle(page('<p>Versie 1-2-2026 en prijs 10.20.2026</p>')).visible_date, false);
});

test('a missing person author or date is reported, not hidden', () => {
  const r = assessArticle(page('<p>x</p>', { author: { '@type': 'Organization', name: 'BG' }, dateModified: undefined }));
  assert.equal(r.person_author, false);
  assert.equal(r.json_ld_dates, false);
});

test('pages without an article node are skipped and invalid JSON-LD does not throw', () => {
  assert.equal(assessArticle('<html><body><main>x</main></body></html>'), null);
  assert.equal(assessArticle('<script type="application/ld+json">{bad</script>'), null);
});

test('the report counts per signal and lists the slugs that miss one', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ai-cite-'));
  await mkdir(join(root, 'blog', 'a'), { recursive: true });
  await mkdir(join(root, 'blog', 'b'), { recursive: true });
  await writeFile(join(root, 'blog', 'a', 'index.html'), page('<time datetime="2026-08-09">x</time><a href="https://www.cbs.nl/">s</a>'));
  await writeFile(join(root, 'blog', 'b', 'index.html'), page('<p>bare</p>'));
  const report = await reportBlog(root);
  assert.equal(report.articles, 2);
  assert.equal(report.totals.visible_date, 1);
  assert.deepEqual(report.missing.external_source_link, ['b']);
  assert.deepEqual(Object.keys(report.totals), SIGNALS);
});

test('the report is advisory: it is not wired into the SEO gate or the build', async () => {
  const { readFile } = await import('node:fs/promises');
  const gate = await readFile(new URL('../tools/seo-technical/gate.mjs', import.meta.url), 'utf8');
  assert.equal(/ai-citability/.test(gate), false);
});
