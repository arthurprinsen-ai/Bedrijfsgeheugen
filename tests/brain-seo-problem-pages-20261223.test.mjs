import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ORIGIN = 'https://www.bedrijfsgeheugen.nl';
const PAGES = {
  'nis2-richtlijn-mkb': 'nis2 richtlijn',
  'erp-overstap-mkb': 'erp overstap mkb',
  'datakwaliteit-mkb': 'datakwaliteit verbeteren'
};
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const expansion = json('site/seo-order-expansion.json');
const locale = json('site/seo-locale-revenue-map.json');
const order = json('site/seo-order-map.json');
const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
const netlify = fs.readFileSync('netlify.toml', 'utf8');
const clusters = fs.readFileSync('tools/clusters.mjs', 'utf8');
const cache = json('config/bg-static-i18n-en.d/2026-12-23-problem-pages-nis2-erp-datakwaliteit.json');

for (const [slug, keyword] of Object.entries(PAGES)) {
  test(`${slug}: source page has the SEO basics and the unchanged primary CTA`, () => {
    const html = fs.readFileSync(`${slug}.html`, 'utf8');
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(title.length <= 60, `title too long: ${title.length}`);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
    assert.match(html, new RegExp(`rel="canonical" href="${ORIGIN}/${slug}"`));
    assert.match(html, /name="description" content="[^"]{80,}"/);
    assert.ok(html.includes(`name="bg-zoekwoord" content="${keyword}"`));
    assert.match(html, /data-money-primary href="https:\/\/www\.bedrijfsgeheugen\.nl\/frisse-blik"/);
    assert.doesNotMatch(html, /calendly/i);
    assert.doesNotMatch(html, /href="[^"]*\.html"/);
  });

  test(`${slug}: registered once as keyword owner in NL and EN, sitemap, redirect and cluster`, () => {
    const owners = expansion.pages.filter(p => p.primary_keyword === keyword);
    assert.equal(owners.length, 1);
    assert.equal(owners[0].route, `${ORIGIN}/${slug}`);
    assert.equal(order.pages.filter(p => p.primary_keyword === keyword).length, 0, 'keyword already owned elsewhere');
    const pair = locale.pages.find(p => p.source_route === `${ORIGIN}/${slug}`);
    assert.ok(pair, 'locale pair missing');
    assert.equal(pair.en.route, `${ORIGIN}/en/${slug}`);
    assert.ok(pair.en.title.length <= 60);
    assert.ok(sitemap.includes(`<loc>${ORIGIN}/${slug}</loc>`));
    assert.ok(netlify.includes(`from = "/${slug}.html"`));
    assert.ok(clusters.includes(`"/${slug}"`));
    assert.ok(cache[html(slug)] !== undefined);
  });
}

function html(slug) {
  return fs.readFileSync(`${slug}.html`, 'utf8').match(/<title>(.*?)<\/title>/)[1];
}

test('the English cache has no empty value', () => {
  for (const [nl, en] of Object.entries(cache)) assert.ok(typeof en === 'string' && en.trim(), nl);
});
