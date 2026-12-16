import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const star = JSON.parse(readFileSync(new URL('../config/growth-north-star-v1.json', import.meta.url), 'utf8'));
test('visitor target is monthly, not cumulative', () => {
  assert.equal(star.targets.human_visitors_per_month, 100000);
  assert.equal(star.targets.human_visitors_12m, undefined);
  assert.match(star.targets.interpretation, /per month/);
  assert.doesNotMatch(star.targets.interpretation, /cumulative human visitors/);
});
