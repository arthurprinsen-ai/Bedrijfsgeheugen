import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ledgerStoryRecentlyUsed } from '../supabase/functions/_shared/company-ledger-story-rotation.mjs';

const onguard = 'Nederlandse bedrijven zetten hun klanten regelmatig onder druk om openstaande facturen te betalen, terwijl betalingsachterstanden vaak worden veroorzaakt door fouten binnen de eigen organisatie. FinTech Barometer van Onguard.';
const yesterday = 'Een klant betaalt een openstaande factuur niet. De FinTech Barometer van Onguard signaleert dat betalingsachterstanden ook door fouten binnen de eigen organisatie ontstaan.';

test('a source that was already posted is recognised although its topic slug is not in the post', () => {
  assert.ok(!yesterday.toLowerCase().includes('debiteuren'));
  assert.equal(ledgerStoryRecentlyUsed(onguard, [yesterday]), true);
});

test('a different story stays available', () => {
  const other = 'Offertes blijven liggen omdat niemand weet wie de opvolging doet na het eerste gesprek.';
  assert.equal(ledgerStoryRecentlyUsed(other, [yesterday]), false);
  assert.equal(ledgerStoryRecentlyUsed('', [yesterday]), false);
});

test('the orchestrator uses it for the company anchor and the publisher releases an unused lease', () => {
  const orchestrator = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');
  assert.match(orchestrator, /ledgerStoryRecentlyUsed\(/);
  const publisher = readFileSync('supabase/functions/powerhouse-social-publisher/index.ts', 'utf8');
  assert.match(publisher, /UNUSED_LEASE_RELEASE_FAILED/);
  assert.match(publisher, /is\('consumed_at',null\)\.is\('revoked_at',null\);/);
});

test('told stories are removed from the list the model sees, and an untold one is always anchored', () => {
  const orchestrator = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');
  assert.match(orchestrator, /personalEntrepreneurProblemSources=personalEntrepreneurProblemSources\.filter\(\(x:any\)=>!storyUsed\(x\.topic_key\)\)/);
  assert.match(orchestrator, /!topicUsed\(x\.topic_key\)\)\s+\|\|companyLibraryAnchor\(runDate,told\)\|\|personalEntrepreneurProblemSources\[0\]\|\|null/);
});

test('artifact history dates become calendar days before the history window reads them', () => {
  const orchestrator = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');
  const normalizer = orchestrator.match(/function normalizeRowJson\(table:string,row:any\)\{[\s\S]*?\n\}/)[0].replace('(table:string,row:any)', '(table,row)');
  const normalizeRow = new Function('const DB_JSON_COLUMNS=new Set();' + normalizer + ';return normalizeRowJson;')();
  assert.equal(normalizeRow('powerhouse_content_artifacts', { run_date: new Date('2026-12-16') }).run_date, '2026-12-16');
  assert.match(orchestrator, /d\.run_date instanceof Date\?d\.run_date\.toISOString\(\)\.slice\(0,10\)/);
});
