import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { KEY, KEY_LOCATION, HOST, sitemapUrls, urlsForChangedPaths, buildPayload, MAX_URLS } from '../scripts/brain/indexnow-submit.mjs';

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

test('the workflow runs after a successful release readback and writes nothing', () => {
  const wf = readFileSync('.github/workflows/indexnow-submit.yml', 'utf8');
  assert.match(wf, /workflows: \['Production Release Readback'\]/);
  assert.match(wf, /workflow_run.conclusion == 'success'/);
  assert.match(wf, /permissions:\s*\n\s*contents: read/);
  assert.doesNotMatch(wf, /contents: write|pull-requests: write/);
});
