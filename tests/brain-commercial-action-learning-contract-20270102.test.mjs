import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
const marker = 'COMMERCIAL_ACTION_LEARNING_V1';
const ref = '.agents/skills/powerhouse-social-cro-funnel/references/commercial-action-learning.md';
test('the existing social and agent-team skills bind one shared commercial learning contract', async () => {
  for (const p of ['.agents/skills/powerhouse-social-cro-funnel/SKILL.md','.agents/skills/powerhouse-agent-team/SKILL.md']) {
    const text = await read(p);
    assert.ok(text.includes(marker), p);
    assert.ok(text.includes('references/commercial-action-learning.md'), p);
  }
});
test('contract captures every channel, held actions and negative feedback without false-green outcomes', async () => {
  const text = await read(ref);
  for (const key of ['post','comment','DM','newsletter','email','HOLD','SKIP','NO_OBSERVED_REPLY','PENDING','UNKNOWN','opt-out','provider receipt','attribution_root_key','learning_id','decision_id','application_id','24/72h/7d','n < 30']) assert.ok(text.includes(key), key);
  assert.match(text,/likes are not leads/i);
  assert.match(text,/no automatic comments/i);
  assert.match(text,/no direct production insert/i);
  assert.match(text,/PROCESSED/);
  assert.match(text,/next actual treatment/i);
});
test('the learning explicitly distinguishes a saved source contract from deployed runtime uptake', async () => {
  const lesson = JSON.parse(await read('brain/learning/2027-01-02-commercial-action-learning-contract-v1.json'));
  assert.equal(lesson.compiler.machine_enforceable, false);
  assert.equal(lesson.evidence.runtime_consumer_ack, 'OPEN');
  assert.equal(lesson.evidence.business_effect, 'UNKNOWN');
  assert.ok(lesson.evaluation.historical_replay.includes('tests/brain-commercial-action-learning-contract-20270102.test.mjs'));
});
