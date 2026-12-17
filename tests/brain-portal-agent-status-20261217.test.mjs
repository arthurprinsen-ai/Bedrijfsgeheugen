import test from 'node:test';
import assert from 'node:assert/strict';
import { projectAgentTeam, projectOtherData } from '../netlify/functions/powerhouse-cro-other-data.mjs';

test('agent health and the handoff watch reach the portal', () => {
  const team = projectAgentTeam(
    [{ agent_id: 'customer', agent_health: 'fout', failing_components: 1, silent_components: 0, last_signal_at: '2026-12-17T09:00:00Z' }],
    [{ status: 'waarschuwing', gemeten_op: '2026-12-17T09:23:00Z', gegevens: { producing: ['a>b'], idle: ['c>d:STALE'], stopped: [] } }]);
  assert.equal(team.status, 'LIVE');
  assert.equal(team.agents[0].health, 'fout');
  assert.deepEqual(team.handoffs.idle, ['c>d:STALE']);
});

test('a failed read is unavailable, never green', () => {
  const team = projectAgentTeam(null, null);
  assert.equal(team.status, 'UNAVAILABLE');
  assert.equal(team.handoffs, null);
  assert.equal(projectOtherData({}).agentTeam.status, 'UNAVAILABLE');
});
