import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEnglishExpertiseRecommendation} from '../supabase/functions/_shared/personal-expertise-series-en.mjs';
import {personalFirstPersonSourceViolations} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';
import {normalizeRecommendationEvidence} from '../supabase/functions/_shared/recommendation-evidence-normalization.mjs';

const sql=readFileSync('supabase/migrations/20261225120000_english_expertise_source_row_object_v1.sql','utf8').replace(/--.*$/gm,'');

test('only the one text-shaped source row is unwrapped, without touching its content',()=>{
  const row=buildEnglishExpertiseRecommendation('2026-12-25');
  assert.ok(sql.includes(`dedupe_key = '${row.dedupe_key}'`));
  assert.match(sql,/jsonb_typeof\(evidence\) = 'string'/);
  assert.match(sql,/set evidence = \(evidence #>> '\{\}'\)::jsonb/);
  assert.equal((sql.match(/\bupdate public\./g)||[]).length,1);
  assert.doesNotMatch(sql,/content_publication_obligations|powerhouse_channel_decisions|status\s*=/);
});
test('text evidence fails the source gate, the same evidence as an object passes',()=>{
  const row=buildEnglishExpertiseRecommendation('2026-12-25');
  const stored={...row,evidence:JSON.stringify(row.evidence)};
  assert.ok(personalFirstPersonSourceViolations(stored.evidence,'2026-12-25').length>0);
  const read=normalizeRecommendationEvidence(stored);
  assert.deepEqual(read.evidence,row.evidence);
  assert.deepEqual(personalFirstPersonSourceViolations(read.evidence,'2026-12-25'),[]);
});
