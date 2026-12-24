import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseDeliveryMetadata, validateDeliveryMetadata, parseDeclaredChangeScope } from './delivery-hygiene.mjs';
import { evaluateBranchHygiene, parseScopeMetadata } from '../delivery-branch-hygiene-guard.mjs';

// Local dry run of the pull-request admission checks. It reuses the exact
// parsers and the scope evaluator the required checks use, so a body that
// passes here is parsed identically in CI. Read-only; it never writes to
// GitHub and never relaxes a rule. Errors block; advisories only inform.

const LABELS = /^(Obligation-ID|Delivery-Lane|Candidate-Type|Base-SHA|Scope-Budget|Change-Scope|Supersedes|Parent-Issue|Writer-Lease-State):/i;
const CLOSURE_PATTERNS = [/^brain\/learning\//, /^docs\/changes\//, /^docs\/development-ledger-events\//, /^tests\/brain-/];
const CLOSURE_EXEMPT_LANES = new Set(['dependency']);

function normalizePath(value) {
  return String(value || '').trim().replace(/^\.\//, '');
}

// A path list that continues on the next line is silently truncated by the
// parsers: only the first line of a field counts. Found live on 2026-12-24
// (SCOPE_CONTAMINATED); the Obligation-ID in the 2026-12-20 squash message had
// the same shape.
function findContinuationLines(body) {
  const lines = String(body || '').split(/\r?\n/);
  const found = [];
  lines.forEach((line, index) => {
    const match = line.match(/^(Obligation-ID|Change-Scope|Scope-Budget|Base-SHA|Delivery-Lane|Candidate-Type):\s*(.*)$/i);
    if (!match) return;
    const next = lines[index + 1];
    if (match[2].trim() === '') {
      found.push({ field: match[1], reason: 'VALUE_ON_NEXT_LINE', line: index + 1 });
    } else if (next !== undefined && next.trim() !== '' && !LABELS.test(next) && !/^#|^---|^_|^[-*]\s/.test(next.trim()) && /^[\w./,*|-]+$/.test(next.trim()) && match[1].toLowerCase() === 'change-scope') {
      found.push({ field: match[1], reason: 'VALUE_CONTINUES_ON_NEXT_LINE', line: index + 1 });
    }
  });
  return found;
}

export function evaluatePrAdmissionPreflight({ body = '', changedPaths = [], policy = {}, mergeBaseSha = '', labels = [] } = {}) {
  const errors = [];
  const advisories = [];
  const paths = [...new Set(changedPaths.map(normalizePath).filter(Boolean))].sort();

  const metadata = parseDeliveryMetadata(body);
  for (const code of validateDeliveryMetadata(metadata, policy).errors) errors.push(code);

  // The metadata reader tolerates a value on the next line, the scope parsers
  // do not: continuation is an error for Change-Scope, an advisory elsewhere.
  for (const item of findContinuationLines(body)) {
    const code = `${item.field.toUpperCase().replace(/-/g, '_')}_${item.reason}`;
    if (item.field.toLowerCase() === 'change-scope') errors.push(code);
    else advisories.push({ code, line: item.line });
  }

  const declared = parseDeclaredChangeScope(body);
  if (!declared.ok) errors.push(declared.reason);

  const scopeMeta = parseScopeMetadata(body);
  if (!Number.isInteger(scopeMeta.maxFiles) || scopeMeta.maxFiles < 1) errors.push('SCOPE_BUDGET_MISSING');
  if (!scopeMeta.expectedPaths?.length) errors.push('CHANGE_SCOPE_MISSING');

  const hygiene = evaluateBranchHygiene({ changedPaths: paths, metadata: scopeMeta, labels });
  if (!hygiene.ok) {
    errors.push(hygiene.state);
    if (hygiene.unexpectedPaths?.length) advisories.push({ code: 'UNEXPECTED_PATHS', paths: hygiene.unexpectedPaths });
  }

  // Declared paths that nothing changed: usually a typo that hides a real file.
  if (declared.ok) {
    const unused = declared.paths.filter(p => !/[*]|\/$/.test(p) && !paths.includes(p));
    if (unused.length) advisories.push({ code: 'DECLARED_PATH_NOT_CHANGED', paths: unused });
  }

  if (mergeBaseSha && metadata.baseSha && metadata.baseSha !== mergeBaseSha.toLowerCase()) {
    advisories.push({ code: 'BASE_SHA_DIFFERS_FROM_MERGE_BASE', baseSha: metadata.baseSha, mergeBase: mergeBaseSha.toLowerCase() });
  }

  const hasClosure = CLOSURE_PATTERNS.every(pattern => paths.some(path => pattern.test(path)));
  if (paths.length && !hasClosure && !CLOSURE_EXEMPT_LANES.has(metadata.deliveryLane)) {
    const missing = CLOSURE_PATTERNS.filter(pattern => !paths.some(path => pattern.test(path))).map(String);
    advisories.push({ code: 'CLOSURE_SET_INCOMPLETE', missing });
  }

  return Object.freeze({ ok: errors.length === 0, errors: [...new Set(errors)], advisories, changedFileCount: paths.length });
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function parseArgs(argv) {
  const out = { base: 'origin/main', bodyFile: '' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--body-file') out.bodyFile = argv[++i];
    else if (argv[i] === '--base') out.base = argv[++i];
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { base, bodyFile } = parseArgs(process.argv.slice(2));
  if (!bodyFile) {
    console.error('usage: node tools/delivery/pr-admission-preflight.mjs --body-file <pr-body.md> [--base origin/main]');
    process.exit(2);
  }
  const mergeBase = git(['merge-base', base, 'HEAD']);
  const changed = git(['diff', '--name-only', `${mergeBase}..HEAD`]).split('\n').filter(Boolean);
  const policy = JSON.parse(readFileSync(new URL('../../config/powerhouse-delivery-hygiene-v1.json', import.meta.url), 'utf8'));
  const result = evaluatePrAdmissionPreflight({ body: readFileSync(bodyFile, 'utf8'), changedPaths: changed, policy, mergeBaseSha: mergeBase });
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
