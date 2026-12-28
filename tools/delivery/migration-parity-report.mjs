// Read-only parity report: Supabase provider migrations vs Git files vs lock.
// Pure compare function plus a small CLI. It changes nothing and never
// replays SQL; it only names the drift and the owner of the fix.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';

const FILE = /^([0-9]{14})_([a-z0-9_]+)\.sql$/;

export function gitIdentities(dir = 'supabase/migrations') {
  const out = [];
  for (const f of readdirSync(dir)) {
    const m = f.match(FILE);
    if (m) out.push({version: m[1], name: m[2]});
  }
  return out;
}

export function lockIdentities(path = 'supabase/migration-history.lock.json') {
  return JSON.parse(readFileSync(path, 'utf8')).applied.map(r => ({version: String(r.version), name: String(r.name)}));
}

function toMap(rows, label) {
  if (!Array.isArray(rows)) throw new Error('MIGRATION_PARITY_INPUT_INVALID:' + label);
  const m = new Map();
  for (const r of rows) {
    const v = String(r?.version || '');
    if (!v) throw new Error('MIGRATION_PARITY_INPUT_INVALID:' + label);
    if (m.has(v)) throw new Error('MIGRATION_PARITY_DUPLICATE_VERSION:' + label + ':' + v);
    m.set(v, String(r?.name || ''));
  }
  return m;
}

// Drift classes and who repairs them (existing owners only, no new writer).
export function compareMigrationParity({provider, git, lock}) {
  const p = toMap(provider, 'provider'), g = toMap(git, 'git'), l = toMap(lock, 'lock');
  if (p.size === 0) throw new Error('MIGRATION_PARITY_PROVIDER_EMPTY_NOT_PROOF');
  const findings = [];
  const add = (code, version, detail, owner) => findings.push({code, version, detail, owner});
  for (const [v, name] of p) {
    if (!g.has(v)) add('APPLIED_WITHOUT_GIT_SOURCE', v, name, 'migration author: land the SQL file through a protected PR');
    else if (g.get(v) !== name) add('NAME_MISMATCH_GIT', v, name + ' != ' + g.get(v), 'migration author: provider identity wins, correct the file name');
    if (!l.has(v)) add('APPLIED_WITHOUT_LOCK_ROW', v, name, 'lock-only PR after provider readback');
    else if (l.get(v) !== name) add('NAME_MISMATCH_LOCK', v, name + ' != ' + l.get(v), 'lock-only PR, provider identity wins');
  }
  for (const v of g.keys()) if (!p.has(v)) add('GIT_FILE_NOT_APPLIED', v, g.get(v), 'delivery owner: applied by preview or merge pipeline, never replay by hand');
  for (const v of l.keys()) if (!p.has(v)) add('LOCK_ROW_NOT_APPLIED', v, l.get(v), 'lock-only PR: remove only with provider proof');
  findings.sort((a, b) => a.version.localeCompare(b.version) || a.code.localeCompare(b.code));
  const latest = m => [...m.keys()].sort().at(-1) || null;
  return {
    ok: findings.length === 0,
    counts: {provider: p.size, git: g.size, lock: l.size},
    latest: {provider: latest(p), git: latest(g), lock: latest(l)},
    findings,
  };
}

// Plans the lock-only change after a migration was applied: the exact rows to
// append, or a refusal. It appends only. It never edits or removes a lock row,
// and it refuses unless the ONLY drift is "applied, file in Git, no lock row".
export function planLockAppend({provider, git, lock}) {
  const report = compareMigrationParity({provider, git, lock});
  const blocking = report.findings.filter(f => f.code !== 'APPLIED_WITHOUT_LOCK_ROW');
  if (blocking.length) throw new Error('MIGRATION_LOCK_APPEND_REFUSED:' + blocking.map(f => f.code + ':' + f.version).join(','));
  const names = new Map(provider.map(r => [String(r.version), String(r.name)]));
  const rows = report.findings.map(f => ({version: f.version, name: names.get(f.version)}));
  const lockLatest = report.latest.lock || '';
  const older = rows.filter(r => r.version < lockLatest);
  if (older.length) throw new Error('MIGRATION_LOCK_APPEND_OUT_OF_ORDER:' + older.map(r => r.version).join(','));
  return {rows, report};
}

export function appendLockRows(path, rows, capturedAt) {
  if (!rows.length) return false;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(capturedAt || '')) throw new Error('MIGRATION_LOCK_CAPTURED_AT_REQUIRED');
  const doc = JSON.parse(readFileSync(path, 'utf8'));
  doc.applied.push(...rows.map(r => ({version: r.version, name: r.name})));
  doc.captured_at = capturedAt;
  writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
  return true;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const file = args.find(a => !a.startsWith('--'));
  if (!file) { console.error('usage: migration-parity-report.mjs <provider-rows.json> [--append-lock --captured-at <UTC ISO>]'); process.exit(2); }
  const input = {provider: JSON.parse(readFileSync(file, 'utf8')), git: gitIdentities(), lock: lockIdentities()};
  if (args.includes('--append-lock')) {
    const at = args[args.indexOf('--captured-at') + 1];
    const {rows} = planLockAppend(input);
    const done = appendLockRows('supabase/migration-history.lock.json', rows, at);
    console.log(JSON.stringify({appended: done ? rows : [], note: 'provider readback is the caller\'s proof; this only appends'}, null, 2));
    process.exit(0);
  }
  const report = compareMigrationParity(input);
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
