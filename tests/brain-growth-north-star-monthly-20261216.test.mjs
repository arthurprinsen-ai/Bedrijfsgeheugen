import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const star = JSON.parse(readFileSync('config/growth-north-star-v1.json', 'utf8'));

test('visitor target is a monthly rate and the cumulative reading is withdrawn', () => {
  assert.equal(star.targets.human_visitors_per_month_at_month_12, 100000);
  assert.ok(!('human_visitors_12m' in star.targets));
  assert.match(star.targets.interpretation, /PER MONTH/);
  assert.match(star.targets.interpretation, /withdrawn/);
});

test('revenue also has a monthly target and both stay unproven', () => {
  assert.match(star.targets.status, /UNPROVEN/);
  assert.equal(star.targets.revenue_eur_12m, 10000000);
  assert.equal(star.targets.revenue_eur_per_month_at_month_12, 1000000);
  assert.match(star.targets.interpretation, /1000000 revenue PER MONTH/);
});
