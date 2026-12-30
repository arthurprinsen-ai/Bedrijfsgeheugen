import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('./integration/portal-v2-production-visual-regression.spec.js', import.meta.url), 'utf8');

test('visual regression outer budget exceeds cumulative explicit inner budgets with bounded capture reserve', () => {
  const inner = [...source.matchAll(/timeout:\s*([\d_]+)/g)].map(m => Number(m[1].replaceAll('_', '')));
  assert.deepEqual(inner, [45000, 30000, 10000, 10000, 10000]);
  const outer = source.match(/test\.setTimeout\(([\d_]+)\)/);
  assert.ok(outer, 'explicit test-local budget required');
  const budget = Number(outer[1].replaceAll('_', ''));
  assert.equal(budget, 150000);
  assert.ok(budget - inner.reduce((a,b) => a+b, 0) >= 45000);
  assert.ok(source.indexOf(outer[0]) < source.indexOf('const workspace=await bootCanvassen(page);'));
});

test('approved baseline comparison remains fail-closed and pixel thresholds stay exact', () => {
  assert.match(source, /test\.skip\(!VISUAL_BASELINE&&!VISUAL_CAPTURE_PATH,/);
  assert.ok(source.includes('await copyFile(VISUAL_BASELINE,snapshotPath);'));
  assert.ok(source.includes("expect(actual).toMatchSnapshot('portal-v2-canvassen.png',{maxDiffPixelRatio:0.001,threshold:0.2});"));
  assert.equal((source.match(/test\.skip\(/g) || []).length, 1);
});
