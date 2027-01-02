import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(`../supabase/migrations/${file}`, import.meta.url), 'utf8');
const sql = read('20270102181000_handoff_audit_follows_own_maturity_v1.sql');
const edits = [...sql.matchAll(/\$old\$([\s\S]*?)\$old\$,\s*\$new\$([\s\S]*?)\$new\$/g)].map(m => ({ before: m[1], after: m[2] }));
const source = read('20270101134500_original_social_handoff_receiver_source_proof_v1.sql');
const start = source.search(/create or replace function public\.powerhouse_original_handoff_receipt_audit_v1\(/i);
const body = source.slice(start);
const patched = edits.reduce((text, e) => text.replace(e.before, () => e.after), body);

const HOUR = 3600e3, DAY = 24 * HOUR;
// Reads the numbers from the patched SQL, so the replay fails when the SQL changes.
const days = pattern => Number(patched.match(pattern)[1]);
const measuredWindow = days(/measured_at is not null then (\d+) else \d+ end/);
const openWindow = days(/measured_at is not null then \d+ else (\d+) end/);
const experimentDue = days(/v_stage:='EXPERIMENT_OUTCOME_NOT_PROVEN';\s+v_due:=r\.measured_at\+interval '(\d+) days'/);

test('the edit applies only to the reviewed function and each anchor occurs once', () => {
  assert.ok(start > 0);
  assert.equal(edits.length, 3);
  assert.match(sql, /IS DISTINCT FROM '07381ddf5ed8777fca27ce2d20e4d56a'/);
  assert.match(sql, /<>1 THEN\s+RAISE EXCEPTION 'HANDOFF_AUDIT_MATURITY_EDIT_NOT_UNIQUE/);
  for (const e of edits) assert.equal(body.split(e.before).length - 1, 1, e.before);
});

test('the early alarm waits for the own start of experiment and learning stages only', () => {
  const branch = patched.slice(patched.indexOf("then 'OVERDUE_RETURN_TO_ORIGINAL_OWNER'\n                when"), patched.indexOf("then 'ORIGINAL_RECEIVER_NOT_CLAIMED_ESCALATE_OWNER'"));
  const guard = branch.match(/and \(excluded\.evidence->>'next_stage' not in\s+\(([^)]*)\)\s+or coalesce\(\(excluded\.evidence->>'stage_execution_mature'\)::boolean,false\)\)/);
  assert.ok(guard, 'maturity guard inside the not-claimed branch');
  assert.deepEqual(guard[1].match(/[A-Z_]{5,}/g), ['EXPERIMENT_OUTCOME_NOT_PROVEN', 'LEARNING_APPLICATION_ACK_MISSING']);
  assert.match(branch, /interval '28 hours'/);
  assert.match(branch, /else interval '6 hours'/);
});

test('an overdue handoff stays red and is judged before any waiting rule', () => {
  assert.ok(patched.indexOf("then 'OVERDUE_RETURN_TO_ORIGINAL_OWNER'") < patched.indexOf("'ORIGINAL_RECEIVER_NOT_CLAIMED_ESCALATE_OWNER'"));
  assert.match(patched, /when v_overdue_count>0 or v_stalled>0 then 'fout'/);
});

test('replay: a handoff measured after one to four days becomes overdue while still audited', () => {
  assert.equal(openWindow, 8);
  for (const publishedToMeasured of [1.2 * DAY, 2 * DAY, 4 * DAY]) {
    const due = publishedToMeasured + experimentDue * DAY;
    assert.ok(due > (openWindow + 1) * DAY, 'the old window closed before the deadline');
    assert.ok(due < (measuredWindow + 1) * DAY, 'the new window contains the deadline');
  }
});

test('the change writes no outcome, claim, schedule or provider call', () => {
  const added = edits.map(e => e.after).join('\n');
  assert.doesNotMatch(added, /END_TO_END_VERIFIED|claim_receipt|'true'|insert into|update public|delete from/i);
  assert.doesNotMatch(sql, /cron\.schedule|net\.http_post/i);
  assert.match(added, /waiting_for_own_start_not_success/);
  assert.match(sql, /FROM PUBLIC,anon,authenticated/);
});
