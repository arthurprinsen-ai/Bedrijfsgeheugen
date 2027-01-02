import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../supabase/migrations/20270102141500_unsent_email_handoff_closes_v1.sql', import.meta.url), 'utf8');
const edits = [...sql.matchAll(/\$old\$([\s\S]*?)\$old\$,\s*\$new\$([\s\S]*?)\$new\$/g)].map(m => ({ before: m[1], after: m[2] }));

test('the edit applies only to the reviewed function and each anchor is checked for uniqueness', () => {
  assert.equal(edits.length, 4);
  assert.match(sql, /IS DISTINCT FROM 'e47ea3db0578e3ccd84cf53f25ebf626'/);
  assert.match(sql, /<>1 THEN\s+RAISE EXCEPTION 'UNSENT_EMAIL_HANDOFF_EDIT_NOT_UNIQUE/);
});

test('an email closes only without any sign that it was sent or answered', () => {
  const stage = edits.find(e => e.after.includes("THEN 'EMAIL_ACTION_CLOSED_NOT_SENT'")).after;
  const guard = stage.slice(0, stage.indexOf("THEN 'EMAIL_ACTION_CLOSED_NOT_SENT'"));
  for (const proof of ["status IN ('expired','skipped')", 'executed_at IS NULL', 'provider_message_id', 'provider_ack_verified', 'possible_provider_side_effect', 'NOT v_mail_reply']) {
    assert.ok(guard.includes(proof), proof);
  }
});

test('closing never claims a result and a revived action opens its handoff again', () => {
  const all = edits.map(e => e.after).join('\n');
  assert.doesNotMatch(all, /'FULFILLED'/);
  assert.match(all, /state=excluded\.state/);
  assert.doesNotMatch(sql, /cron\.schedule|net\.http_post|DELETE FROM/i);
});

test('a newsletter day closes only when it is past and nothing was prepared or sent', () => {
  const day = edits.find(e => e.after.includes('NO_NEWSLETTER_PREPARED_DAY_CLOSED')).after;
  assert.match(day, /business_period<v_day::text/);
  assert.match(day, /'due_prepared_actions'='0'/);
  assert.match(day, /'send_proven'='false'/);
});
