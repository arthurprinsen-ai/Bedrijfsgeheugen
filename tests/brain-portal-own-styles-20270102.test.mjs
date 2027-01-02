import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync('portal-v2/index.html', 'utf8');
const sources = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"|<script[^>]+src="([^"]+)"/g)].map(match => match[1] || match[2]);

test('the portal loads its own styles and scripts from the version being served', () => {
  assert.ok(sources.length > 20);
  assert.deepEqual(sources.filter(source => /^(https?:)?\/\//.test(source)), []);
});

test('every linked style and script exists in this version', () => {
  const missing = sources.map(source => source.split('?')[0]).filter(path => !existsSync(path.startsWith('/') ? path.slice(1) : `portal-v2/${path.replace(/^\.\//, '')}`));
  assert.deepEqual(missing, []);
});
