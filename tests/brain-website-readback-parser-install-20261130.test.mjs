import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The SEO readback imports parse5, so every job that runs it installs dependencies first.
const read = name => readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8');

for (const name of ['canonical-brand-shell-live-readback.yml', 'seo-order-engine.yml']) {
  test(`${name} installs dependencies after each Node setup`, () => {
    const jobs = read(name).split(/^  (?=[a-z0-9_-]+:\n)/m).filter(job => job.includes('actions/setup-node@'));
    assert.ok(jobs.length > 0);
    for (const job of jobs) {
      const install = job.indexOf('npm install --ignore-scripts');
      assert.ok(install > job.indexOf('actions/setup-node@'));
      const firstUse = job.search(/seo-order-\*|seo-order-live-readback|seo-order-engine\/live-readback/);
      if (firstUse !== -1) assert.ok(install < firstUse);
    }
  });
}
