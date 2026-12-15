import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');

test('with a ledger anchor the company brief is a concrete topic with its dated source', () => {
  assert.match(source, /const companyBrief=companyLedgerAnchor/);
  assert.match(source, /Schrijf één bedrijfspost over het ondernemersprobleem/);
  assert.match(source, /Bronanker \(extern, gedateerd/);
});

test('the growth goal of the recommendation stays only as style direction', () => {
  assert.match(source, /Stijlrichting uit de dagaanbeveling/);
  assert.match(source, /brief:companyBrief\|\|recommendation\?\.reason\|\|pending\.delivery_evidence\?\.content_brief\|\|pending\.rationale,/);
});

test('without an anchor the original brief is untouched', () => {
  assert.match(source, /: null;\s*\n/);
  assert.match(source, /brief:companyBrief\|\|recommendation\?\.reason/);
});
