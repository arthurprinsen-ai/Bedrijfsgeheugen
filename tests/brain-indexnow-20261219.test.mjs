import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { KEY, KEY_LOCATION, HOST, sitemapUrls, urlsForChangedPaths, buildPayload, safeUrl, MAX_URLS } from '../scripts/brain/indexnow-submit.mjs';

const sitemap = sitemapUrls(readFileSync('sitemap.xml', 'utf8'));

test('the public key file exists and holds exactly the key', () => {
  assert.match(KEY, /^[0-9a-f]{32}$/);
  assert.ok(existsSync(`${KEY}.txt`));
  assert.equal(readFileSync(`${KEY}.txt`, 'utf8').trim(), KEY);
  assert.equal(KEY_LOCATION, `https://${HOST}/${KEY}.txt`);
});

test('only changed html pages that are in the sitemap are submitted', () => {
  const urls = urlsForChangedPaths(['afas-koppeling.html', 'blog/kennis-borgen-in-je-bedrijf/index.html', 'tests/x.test.mjs', 'not-in-sitemap-page.html', 'docs/a.md'], sitemap);
  assert.ok(urls.every((u) => sitemap.includes(u)), 'never a URL outside the sitemap');
  assert.ok(urls.length >= 1);
  assert.ok(!urls.some((u) => /tests|docs|not-in-sitemap/.test(u)));
  assert.deepEqual(urlsForChangedPaths([], sitemap), []);
});

test('the payload follows the IndexNow format and is capped', () => {
  const p = buildPayload(['https://www.bedrijfsgeheugen.nl/']);
  assert.deepEqual(Object.keys(p).sort(), ['host', 'key', 'keyLocation', 'urlList']);
  assert.ok(urlsForChangedPaths(sitemap.map((u) => new URL(u).pathname.replace(/\/$/, '') + '.html'), sitemap).length <= MAX_URLS);
});

test('the submit step is non-blocking, runs only after a successful readback and adds no workflow file', () => {
  const wf = readFileSync('.github/workflows/production-release-readback.yml', 'utf8');
  const i = wf.indexOf('Notify IndexNow');
  assert.ok(i > 0);
  const step = wf.slice(i, wf.indexOf('- name: Explain production readback failure'));
  assert.match(step, /if: success\(\)/);
  assert.match(step, /continue-on-error: true/);
  assert.match(step, /scripts\/brain\/indexnow-submit\.mjs/);
  assert.match(wf, /permissions:\s*\n\s*contents: read\s*\n\s*pull-requests: read/);
  assert.doesNotMatch(wf, /contents: write/);
  assert.equal(existsSync('.github/workflows/indexnow-submit.yml'), false);
});

test('payload only carries URLs on our own host with plain path characters', () => {
  const payload = buildPayload([
    'https://www.bedrijfsgeheugen.nl/blog/x/',
    'https://evil.example/blog/x/',
    'https://www.bedrijfsgeheugen.nl/a b',
    'https://www.bedrijfsgeheugen.nl/../etc',
    'https://www.bedrijfsgeheugen.nl/a?x=1',
  ]);
  assert.deepEqual(payload.urlList, ['https://www.bedrijfsgeheugen.nl/blog/x/']);
  assert.equal(safeUrl('https://www.bedrijfsgeheugen.nl/'), 'https://www.bedrijfsgeheugen.nl/');
});
