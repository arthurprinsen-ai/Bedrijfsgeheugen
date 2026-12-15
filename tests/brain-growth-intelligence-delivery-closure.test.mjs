import test from 'node:test';
import assert from 'node:assert/strict';
import { runGrowthDecisionCycle } from '../tools/growth-intelligence/decision-core.mjs';
import { heartbeatGrowthTick } from '../tools/growth-intelligence/heartbeat-adapter.mjs';
import { createGrowthIntelligenceDaily } from '../netlify/functions/growth-intelligence-daily.mjs';

test('historical replay: classify verified growth signal without autonomous publication',()=>{
 const now=Date.UTC(2026,9,25);
 const signal={id:'replay-scan',type:'scan_abandonment',observedAt:now,estimatedIncrementalMargin:2900,confidence:.8,dataQuality:.9,effortHours:3,risk:.1};
 const output=heartbeatGrowthTick({cycleId:'replay',events:[{provider:'ga4',verified:false,evidenceId:'unverified',signal}]},{now});
 assert.equal(output.opportunities.length,0);
 assert.equal(output.publishReady,false);
 assert.equal(output.revenueVerified,false);
});

test('the existing Growth/Market scorecard traces the real CTA source without claiming delivery or conversion', async () => {
  const canonical = 'https://www.bedrijfsgeheugen.nl/product';
  const event = (event_id, occurred_at, extra = {}) => ({
    canonical, event_id, occurred_at, event_type: 'primary_cta_click', is_robot: false, ...extra
  });
  const records = [];
  const store = {
    listInputs: async () => ({ growthEvents: [
      event('cta-older', '2026-12-05T05:10:00Z'),
      event('cta-exact', '2026-12-05T08:10:12.337Z'),
      event('cta-robot', '2026-12-05T08:11:00Z', { is_robot: true }),
      event('cta-unknown', '2026-12-05T08:11:00Z', { is_robot: null }),
      event('cta-future', '2026-12-07T08:12:00Z'),
      event('cta-external', '2026-12-05T08:12:00Z', { canonical: 'https://example.org/product' }),
      event('cta-unregistered', '2026-12-05T08:12:00Z', { canonical: 'https://www.bedrijfsgeheugen.nl/unregistered' }),
      event('generic-click', '2026-12-05T08:13:00Z', { event_type: 'secondary_cta_click' })
    ] }),
    recordBrain: async record => records.push(record)
  };
  await createGrowthIntelligenceDaily({ store, now: () => new Date('2026-12-06T06:00:00Z') })();
  const scorecard = records.find(record => record.record_id === 'growth-intelligence-scorecard-2026-12-06');
  assert.deepEqual(scorecard.evidence_ids, ['growth_events:cta-exact']);
  const page = scorecard.payload.cro_page_observations.find(row => row.canonical === canonical);
  assert.deepEqual(page.latestObservedPrimaryCta, {
    sourceRef: 'growth_events:cta-exact', occurredAt: '2026-12-05T08:10:12.337Z'
  });
  assert.equal(page.ctaRate, null);
  assert.equal(page.qualifiedLeads, null);
  assert.equal(scorecard.result.commercial_revenue_verified_by_this_run, false);
  assert.equal(scorecard.result.cro_live_changes_verified, null);
});
