import assert from 'node:assert/strict';
import test from 'node:test';
import { createGrowthIntelligenceDaily } from '../netlify/functions/growth-intelligence-daily.mjs';

const now = () => new Date('2026-12-01T18:00:00Z');

async function run(bilingualKeywords, keywords = []) {
  // Match the production batch's upsert identity so collisions lose a record here too.
  const records = new Map();
  const store = {
    listInputs: async () => ({ bilingualKeywords, keywords }),
    recordBrain: async record => records.set(record.record_id, record),
  };
  await createGrowthIntelligenceDaily({ store, now })();
  return [...records.values()];
}

test('Growth Intelligence retains every SEO market and full search term through Brain upsert', async () => {
  const prefix = 'enterprise integration '.repeat(5);
  const input = [
    { keyword: 'AI koppeling', locale: 'nl', market: 'Netherlands', canonical_owner: '/nl', revenue_opportunity_score: 80 },
    { keyword: 'AI koppeling', locale: 'nl', market: 'Belgium', canonical_owner: '/be', revenue_opportunity_score: 70 },
    { keyword: 'AI koppeling', locale: 'en', market: 'Netherlands', canonical_owner: '/en', revenue_opportunity_score: 60 },
    { keyword: `${prefix}AFAS`, locale: 'en', market: 'United Kingdom', revenue_opportunity_score: 50 },
    { keyword: `${prefix}Exact`, locale: 'en', market: 'United Kingdom', revenue_opportunity_score: 40 },
  ];
  const legacyDuplicate = [{ zoekwoord: ' AI KOPPELING ', locale: 'NL', market: 'netherlands', kansscore: 90 }];
  const first = await run(input, legacyDuplicate);
  const entities = first.filter(record => record.payload?.entity_type === 'market_whitespace');
  const relations = first.filter(record => record.payload?.relation === 'indicates_gap');

  assert.equal(entities.length, 5);
  assert.equal(relations.length, 5);
  assert.deepEqual(entities.slice(0, 3).map(record => record.payload.canonical_owner), ['/nl', '/be', '/en']);
  for (const entity of entities) {
    const relation = relations.find(record => `market-topic:${record.payload.to.key}` === entity.subject_id);
    assert.ok(relation);
    assert.deepEqual(relation.evidence_ids, entity.evidence_ids);
    assert.equal(entity.idempotency_key, entity.record_id);
  }
  assert.equal(new Set(entities.map(record => record.evidence_ids[0])).size, 5);
  assert.deepEqual((await run([...input].reverse(), legacyDuplicate)).map(record => record.record_id).sort(),
    first.map(record => record.record_id).sort());
});
