import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const contract = read('supabase/migrations/20261215140000_powerhouse_external_signal_feeds_v1.sql');
const status = read('supabase/migrations/20261216100000_agent_handoff_status_v1.sql');
const skill = read('.agents/skills/powerhouse-agent-team/SKILL.md');

test('every contracted evidence relation is measured by the status view', () => {
  const block = contract.slice(contract.indexOf('powerhouse_agent_handoff_contract_v1'), contract.indexOf(') v(producer_agent_id'));
  const relations = new Set([...block.matchAll(/,'([a-z0-9_]+)'\),?\n/g)].map((m) => m[1]));
  assert.equal(relations.size, 11);
  for (const relation of relations) assert.ok(status.includes(`public.${relation}`), relation);
});

test('status view is read-only and private', () => {
  assert.match(status, /security_invoker=true/);
  assert.match(status, /revoke all on public\.powerhouse_agent_handoff_status_v1 from public,anon,authenticated/);
  assert.doesNotMatch(status, /\b(insert into|update public|delete from)\b/i);
});

test('skill carries all twelve agents, the goal and the outcome bar', () => {
  for (const agent of ['revenue', 'sales', 'marketing', 'content', 'seo', 'cro', 'data_science_ml', 'innovation', 'engineering', 'operations', 'cfo', 'customer'])
    assert.ok(skill.includes(`| ${agent} |`), agent);
  assert.match(skill, /EUR 10M revenue and 100,000 human visitors per month/);
  assert.match(skill, /never evidence of an outcome/);
  assert.match(read('AGENTS.md'), /powerhouse-agent-team\/SKILL\.md/);
});

test('migration lock row is recorded after provider readback', () => {
  const lock = JSON.parse(fs.readFileSync(new URL('../supabase/migration-history.lock.json', import.meta.url), 'utf8'));
  assert.ok(lock.applied.some((entry) => entry.version === '20261216100000'));
});
