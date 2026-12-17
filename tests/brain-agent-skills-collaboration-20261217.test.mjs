import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../.agents/skills/', import.meta.url);

test('the first batch of agent skills points to the team rules and the handoff watch', () => {
  const skills = ['deployment-capability-recovery',
    'instagram-composio-publisher',
    'linkedin-composio-publisher',
    'merge-capability-guard',
    'personal-linkedin-life-only',
    'portal-living-interface',
    'powerhouse-ai-model-intelligence',
    'powerhouse-autonomous-engineering-fabric',
    'powerhouse-browser-gate-boundedness',
    'powerhouse-cms-editorial',
    'powerhouse-company-intelligence-os',
    'powerhouse-connector-response-normalization',
    'powerhouse-continuity',
    'powerhouse-current-main-reconstruction',
    'powerhouse-daily-full-connection-enrichment',
    'powerhouse-delivery-concurrency',
    'powerhouse-delivery-self-optimization',
    'powerhouse-foresight-prediction-intelligence',
    'powerhouse-github-acceleration-stack',
    'powerhouse-green-assurance',
    'powerhouse-growth-swarm',
    'powerhouse-linkedin-company-growth',
    'powerhouse-linkedin-sales-machine',
    'powerhouse-management-accounting-intelligence',
    'powerhouse-manual-sales-handoff',
    'powerhouse-need-discovery',
    'powerhouse-netlify-production-truth',
    'powerhouse-persuasion-revenue',
    'powerhouse-post-merge-codeql',
    'powerhouse-recovery-proof'];
  for (const name of skills) {
    const text = readFileSync(new URL(`${name}/SKILL.md`, root), 'utf8');
    assert.match(text, /powerhouse-agent-team\/SKILL\.md/, name);
    assert.match(text, /powerhouse-handoff-watch-v1/, name);
    assert.match(text, /Never bypass a gate/, name);
  }
});
