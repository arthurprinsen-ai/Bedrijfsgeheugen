import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

// Ratchet: HTTP responses of edge functions must not carry raw database or provider messages.
// Detailed text stays in server logs; the response carries a stable code only.
const ROOT = 'supabase/functions';
const LEAK = /detail\s*:\s*(?:String\(\s*)?\(?\s*(?:error|e|err)(?:\s+as\s+\w+\))?\s*\)?\??\.message/;

// Known remaining sites (admin or internal callers). The list may only shrink.
const ALLOWED = new Map([
  ['growth-datahub-ingest/index.ts', 1],
  ['powerhouse-predictive-engine/index.ts', 1],
]);

const files = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => `${d.name}/index.ts`)
  .filter((f) => existsSync(`${ROOT}/${f}`));

test('edge function responses do not leak raw error messages beyond the shrinking allowlist', () => {
  const found = new Map();
  for (const f of files) {
    const n = readFileSync(`${ROOT}/${f}`, 'utf8').split('\n').filter((l) => LEAK.test(l)).length;
    if (n) found.set(f, n);
  }
  for (const [f, n] of found) {
    assert.ok((ALLOWED.get(f) || 0) >= n, `${f} returns raw error text in ${n} response(s); log it server-side and return a stable code`);
  }
});

test('payment checkout returns a code only and never logs (Mollie rule)', () => {
  const s = readFileSync(`${ROOT}/bg-mollie-checkout/index.ts`, 'utf8');
  assert.doesNotMatch(s, /console\./);
  assert.doesNotMatch(s, /error:\s*'checkout_provider_failed'\s*,\s*detail/);
});

test('public intake and checkout functions log details server-side and return codes only', () => {
  const cases = {
    'commercial-lead-ingest/index.ts': ['LEAD_STORE_FAILED'],
    'powerhouse-scan-ingest/index.ts': ['SCAN_HISTORY_FAILED'],
    'growth-datahub-ingest/index.ts': ['EVENT_STORE_FAILED', 'OUTCOME_STORE_FAILED', 'BRAIN_QUEUE_UPDATE_FAILED'],
    'bg-dagoverzicht/index.ts': ['LEZEN_MISLUKT', 'CONTENT_LEZEN_MISLUKT', 'PDF_MAKEN_MISLUKT', 'MELDEN_MISLUKT'],
  };
  for (const [f, codes] of Object.entries(cases)) {
    const s = readFileSync(`${ROOT}/${f}`, 'utf8');
    for (const c of codes) {
      assert.match(s, new RegExp(`console\\.error\\('${c}'`), `${f}: ${c} must be logged server-side`);
      assert.doesNotMatch(s, new RegExp(`error:\\s*'${c}'\\s*,\\s*detail`), `${f}: ${c} must not carry detail`);
    }
  }
});
