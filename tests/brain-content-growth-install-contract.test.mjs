import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const path = '.github/workflows/content-growth-ci.yml';
const install = 'npm install --ignore-scripts --prefer-offline --no-audit --no-fund --loglevel=error';
function assertInstallBeforeTests(source) {
  const lines = source.split(/\r?\n/);
  const setup = lines.findIndex(line => /^\s*- uses: actions\/setup-node@v7\s*$/.test(line));
  const installIndex = lines.findIndex(line => line.trim() === 'run: ' + install);
  const nativeTests = lines.findIndex(line => line.trim() === 'run: node --test tests/content-growth-*.test.mjs');
  const seoTests = lines.findIndex(line => line.trim() === 'run: node --test tests/seo-growth-*.test.mjs tests/seo-order-*.test.mjs');
  assert.ok(setup >= 0 && installIndex > setup && nativeTests > installIndex && seoTests > installIndex, 'declared parser dependency must be installed with scripts disabled before native and SEO tests');
}

test('native content growth uses the declared parser dependency before running unchanged tests', () => {
  const workflow = readFileSync(path, 'utf8');
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(manifest.dependencies.parse5, /^\d+\.\d+\.\d+$/);
  assertInstallBeforeTests(workflow);
  assert.throws(() => assertInstallBeforeTests(workflow.replace('run: ' + install, 'run: npm install')));
  assert.throws(() => assertInstallBeforeTests(workflow.replace('run: ' + install, 'run: echo skipped')));
  assert.throws(() => assertInstallBeforeTests(workflow.replace('run: ' + install, 'run: echo misplaced') + '\n        run: ' + install));
});
