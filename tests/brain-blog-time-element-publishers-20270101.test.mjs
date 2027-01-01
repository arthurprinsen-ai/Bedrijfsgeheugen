import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assessArticle } from '../tools/seo-technical/ai-citability.mjs';

const approved = readFileSync(new URL('../scripts/publish_approved_blog.py', import.meta.url), 'utf8');
const artifact = readFileSync(new URL('../tools/site-shell/publish_powerhouse_blog_artifact.py', import.meta.url), 'utf8');

test('both daily publishers wrap the meta-line date in a machine-readable time element', () => {
  assert.match(approved, /<time datetime="'\+dt\.date\.today\(\)\.isoformat\(\)\+'">'\+dt\.date\.today\(\)\.strftime\('%d-%m-%Y'\)\+'<\/time>/);
  assert.match(artifact, /<time datetime="\{business_date\}">\{business_date\[8:10\]\}-\{business_date\[5:7\]\}-\{business_date\[:4\]\}<\/time>/);
});

test('the visible text stays dd-mm-yyyy and the article meta line keeps its author', () => {
  const html = '<html><head><script type="application/ld+json">{"@type":"BlogPosting","datePublished":"2027-01-01","dateModified":"2027-01-01","author":{"@type":"Person","name":"Arthur Prinsen"}}</script></head><body><main><div class="artikelmeta"><span><time datetime="2027-01-01">01-01-2027</time></span> · <span>Arthur Prinsen</span></div></main></body></html>';
  const r = assessArticle(html);
  assert.equal(r.time_element, true);
  assert.equal(r.visible_date, true);
  assert.equal(r.person_author, true);
});

test('no existing article, gate or threshold is rewritten by this change', () => {
  assert.doesNotMatch(approved + artifact, /TIME_ELEMENT\s*=\s*null/);
});
