import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isScannerClickBurst } from '../supabase/functions/_shared/scanner-click-burst.mjs';

const at = (ms, doel, extra = {}) => ({ gebeurtenis: 'klik', gebeurd_op: new Date(Date.UTC(2026, 11, 19, 7, 5, 0) + ms).toISOString(), element_soort: 'link', element_tekst: doel, element_doel: `/${doel}`, ...extra });

test('four clicks on different elements within one second are a scanner', () => {
  assert.equal(isScannerClickBurst([at(0, 'a'), at(200, 'b'), at(400, 'c'), at(900, 'd')]), true);
});

test('a person clicking a few elements over several seconds is not a scanner', () => {
  assert.equal(isScannerClickBurst([at(0, 'a'), at(3000, 'b'), at(7000, 'c'), at(12000, 'd')]), false);
});

test('rage clicks on one element are not treated as a scanner', () => {
  assert.equal(isScannerClickBurst([at(0, 'a'), at(100, 'a'), at(200, 'a'), at(300, 'a'), at(400, 'a')]), false);
});

test('page views, missing timestamps and bad input never flag a session', () => {
  assert.equal(isScannerClickBurst([{ gebeurtenis: 'pagina', gebeurd_op: new Date().toISOString() }]), false);
  assert.equal(isScannerClickBurst([at(0, 'a', { gebeurd_op: null }), at(1, 'b', { gebeurd_op: null }), at(2, 'c', { gebeurd_op: null }), at(3, 'd', { gebeurd_op: null })]), false);
  assert.equal(isScannerClickBurst(undefined), false);
});

test('the ingest uses the rule and still stores no user agent', () => {
  const src = readFileSync('supabase/functions/bg-interactie/index.ts', 'utf8');
  assert.match(src, /isScannerClickBurst\(/);
  assert.doesNotMatch(src, /user_agent\s*:/);
});
