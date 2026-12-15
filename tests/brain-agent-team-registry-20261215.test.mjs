import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const sql = read('supabase/migrations/20261215120000_powerhouse_agent_team_registry_v1.sql');
const registry = sql.slice(sql.indexOf('powerhouse_agent_objective_registry_v1'), sql.indexOf('powerhouse_agent_handoff_contract_v1'));
const agentIds = [...registry.matchAll(/^\s*\('([a-z_]+)'/gm)].map((m) => m[1]);

test('registry keeps the six original agents and adds the six missing roles', () => {
  for (const id of ['revenue', 'operations', 'cfo', 'content', 'customer', 'engineering']) assert.ok(agentIds.includes(id), id);
  for (const id of ['cro', 'seo', 'data_science_ml', 'innovation', 'sales', 'marketing']) assert.ok(agentIds.includes(id), id);
  assert.equal(new Set(agentIds).size, agentIds.length);
});

test('every handoff references agents that exist in the registry', () => {
  const contract = sql.slice(sql.indexOf('powerhouse_agent_handoff_contract_v1'), sql.indexOf('powerhouse_agent_team_health_v1'));
  const edges = [...contract.matchAll(/^\s*\('([a-z_]+)'(?:::text)?,'([a-z_]+)'/gm)];
  assert.ok(edges.length >= 10);
  for (const [, from, to] of edges) {
    assert.ok(agentIds.includes(from), from);
    assert.ok(agentIds.includes(to), to);
  }
});

test('views stay service_role only and invoker-secured', () => {
  for (const view of ['powerhouse_agent_objective_registry_v1', 'powerhouse_agent_handoff_contract_v1', 'powerhouse_agent_team_health_v1']) {
    assert.match(sql, new RegExp(`create or replace view public\\.${view}\\s+with \\(security_invoker=true\\)`));
    assert.match(sql, new RegExp(`revoke all on public\\.${view} from public,anon,authenticated`));
    assert.match(sql, new RegExp(`grant select on public\\.${view} to service_role`));
  }
});

test('migration lock row is reconciled separately after provider readback', () => {
  const lock = JSON.parse(read('supabase/migration-history.lock.json'));
  const applied = (lock.applied || []).some((entry) => entry.version === '20261215120000');
  assert.equal(applied, false);
});
