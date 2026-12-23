import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeActionPileup} from '../tools/delivery/unconsumed-action-pileup-report.mjs';

const now = '2026-12-23T06:00:00Z';
const row = (subject, day, over = {}) => ({action_type: 'seo_problem_switch_page', subject_key: subject, status: 'waiting', created_at: `2026-12-${day}T23:22:00Z`, due_at: `2026-12-${day}T23:22:00Z`, ...over});

test('same subject written on several days and never consumed is a handoff break', () => {
  const r = summarizeActionPileup({now, rows: [row('s:a', '19'), row('s:a', '20'), row('s:a', '21'), row('s:a', '22')]});
  assert.equal(r.ok, false);
  assert.equal(r.findings[0].code, 'REPEATED_PRODUCER_NO_CONSUMER');
  assert.equal(r.findings[0].waiting, 4);
  assert.equal(r.findings[0].distinct_days, 4);
  assert.equal(r.summary.repeatedSubjects, 1);
});

test('a single overdue row is plain overdue, not a repeat', () => {
  const r = summarizeActionPileup({now, rows: [row('s:b', '20')]});
  assert.equal(r.findings[0].code, 'OVERDUE_WAITING');
});

test('rows that are not yet due or not waiting are ignored', () => {
  const r = summarizeActionPileup({now, rows: [row('s:c', '22', {due_at: '2026-12-24T00:00:00Z'}), row('s:c', '21', {status: 'done'})]});
  assert.equal(r.ok, true);
  assert.deepEqual(r.findings, []);
});

test('findings are sorted by waiting count and counted per subject', () => {
  const r = summarizeActionPileup({now, rows: [row('s:x', '20'), row('s:y', '19'), row('s:y', '20'), row('s:y', '21')]});
  assert.deepEqual(r.findings.map(f => f.subject_key), ['s:y', 's:x']);
  assert.equal(r.summary.waitingInFindings, 4);
});

test('invalid input fails closed instead of reporting ok', () => {
  assert.throws(() => summarizeActionPileup({now, rows: null}), /ACTION_PILEUP_INPUT_INVALID/);
  assert.throws(() => summarizeActionPileup({now: 'x', rows: []}), /ACTION_PILEUP_INPUT_INVALID/);
  assert.throws(() => summarizeActionPileup({now, rows: [row('s:z', '20', {created_at: 'nope'})]}), /ACTION_PILEUP_INPUT_INVALID/);
});
