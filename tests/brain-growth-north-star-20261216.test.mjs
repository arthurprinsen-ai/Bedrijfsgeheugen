import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const star = JSON.parse(readFileSync('config/growth-north-star-v1.json', 'utf8'));
const ROLES = ['seo_technical', 'seo_content', 'content', 'online_marketing', 'marketing', 'cro', 'sales', 'data_science_ml', 'innovation'];

test('targets are the ones Arthur set and are never presented as achieved', () => {
  assert.equal(star.targets.human_visitors_per_month_at_month_12, 100000);
  assert.equal(star.targets.human_visitors_12m, undefined);
  assert.match(star.targets.interpretation, /PER MONTH/);
  assert.equal(star.targets.revenue_eur_12m, 10000000);
  assert.equal(star.targets.revenue_eur_per_month_at_month_12, 1000000);
  assert.equal(star.targets.deadline, '2027-12-16');
  assert.match(star.targets.status, /UNPROVEN/);
});

test('every growth role exists once and reads only declared data sources', () => {
  const roles = star.agents.map((a) => a.role);
  assert.deepEqual([...roles].sort(), [...ROLES].sort());
  const keys = new Set([...star.data_sources.map((s) => s.key), 'keyword_clusters_priority']);
  for (const agent of star.agents) {
    assert.ok(agent.reads.length > 0, agent.role);
    for (const key of agent.reads) assert.ok(keys.has(key), `${agent.role} reads unknown source ${key}`);
    assert.ok(agent.owns && agent.daily_output, agent.role);
  }
});

test('every data source names a store or a provider and a refresh', () => {
  for (const source of star.data_sources) {
    assert.ok(source.store || source.provider, source.key);
    assert.ok(source.refresh, source.key);
  }
});

test('baseline totals come from the provider, not from summing hidden-query rows', () => {
  const sc = star.baseline_2026_12_16.search_console_90d;
  assert.ok(sc.clicks >= sc.branded_clicks_in_query_rows);
  assert.ok(sc.impressions > sc.clicks);
});

test('priority clusters are unique pages and the rules keep the CTA and experiment guards', () => {
  const pages = star.keyword_clusters_priority.flatMap((c) => c.pages);
  assert.equal(new Set(pages).size, pages.length);
  const rules = star.rules.join(' ');
  assert.match(rules, /experiment/i);
  assert.match(rules, /human traffic/i);
  assert.match(rules, /primary CTA/i);
});
