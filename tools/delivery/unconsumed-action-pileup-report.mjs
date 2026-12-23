// Read-only report: sales/growth actions that producers keep writing while no
// consumer ever moves them. A waiting row that is older than its due date and
// repeats the same subject every day is a broken handoff, not a backlog.
// Pure function plus a small CLI. It changes nothing and sends nothing.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const DAY = 86400000;

function ts(v, label) {
  const t = Date.parse(v);
  if (!Number.isFinite(t)) throw new Error('ACTION_PILEUP_INPUT_INVALID:' + label);
  return t;
}

// rows: {action_type, subject_key, status, created_at, due_at}
export function summarizeActionPileup({rows, now, minRepeatDays = 3}) {
  if (!Array.isArray(rows)) throw new Error('ACTION_PILEUP_INPUT_INVALID:rows');
  const nowMs = ts(now, 'now');
  const groups = new Map();
  for (const r of rows) {
    if (r.status !== 'waiting') continue;
    const key = `${r.action_type}|${r.subject_key}`;
    const g = groups.get(key) || {action_type: r.action_type, subject_key: r.subject_key, waiting: 0, days: new Set(), oldest: Infinity, overdue: 0};
    const created = ts(r.created_at, 'created_at');
    g.waiting += 1;
    g.days.add(new Date(created).toISOString().slice(0, 10));
    g.oldest = Math.min(g.oldest, created);
    if (r.due_at && ts(r.due_at, 'due_at') < nowMs) g.overdue += 1;
    groups.set(key, g);
  }
  const findings = [];
  for (const g of groups.values()) {
    const repeatDays = g.days.size;
    const code = repeatDays >= minRepeatDays && g.overdue === g.waiting
      ? 'REPEATED_PRODUCER_NO_CONSUMER'
      : g.overdue > 0 ? 'OVERDUE_WAITING' : null;
    if (!code) continue;
    findings.push({
      code, action_type: g.action_type, subject_key: g.subject_key,
      waiting: g.waiting, distinct_days: repeatDays, oldest_age_days: Math.floor((nowMs - g.oldest) / DAY),
      owner: code === 'REPEATED_PRODUCER_NO_CONSUMER'
        ? 'producer owner: dedupe per subject, and name or repair the consumer; do not add rows'
        : 'action owner: execute, reject with a reason, or write the one human action on START HIER',
    });
  }
  findings.sort((a, b) => b.waiting - a.waiting || a.subject_key.localeCompare(b.subject_key));
  const total = findings.reduce((n, f) => n + f.waiting, 0);
  const distinct = new Set(findings.filter(f => f.code === 'REPEATED_PRODUCER_NO_CONSUMER').map(f => f.subject_key)).size;
  return {ok: findings.length === 0, summary: {waitingInFindings: total, repeatedSubjects: distinct}, findings};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error('usage: unconsumed-action-pileup-report.mjs <sales-actions.json> [now-iso]'); process.exit(2); }
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const report = summarizeActionPileup({rows: Array.isArray(raw) ? raw : raw.rows, now: process.argv[3] || new Date().toISOString()});
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
