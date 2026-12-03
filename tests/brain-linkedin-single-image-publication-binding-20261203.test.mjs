import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../supabase/migrations/20261203185000_linkedin_single_image_publication_binding_v1.sql',import.meta.url),'utf8');

test('existing issue and consume paths both require the same exact LinkedIn media proof', () => {
  assert.equal(sql.match(/not public\.powerhouse_linkedin_single_image_binding_v1\(/g)?.length,2);
  assert.match(sql,/and public\.powerhouse_linkedin_single_image_binding_v1\(/);
  assert.match(sql,/approved_manifest' = p_generation_evidence->'linkedin_image_manifest'/);
  assert.match(sql,/exact_file_bytes_verified/);
  assert.match(sql,/independent_final_review_verified/);
  assert.match(sql,/'final_text_hash', p_text_hash, 'final_media_sha256', p_media_hash/);
  assert.match(sql,/consumed_at is null and revoked_at is null and expires_at>now\(\)/);
  assert.match(sql,/DAILY_CHANNEL_PUBLICATION_ALREADY_CONSUMED/);
});

test('hold current Instagram proof and restrict direct access to the matching helper', () => {
  assert.match(sql,/EXACT_FINAL_MIRA_REEL_PROOF_REQUIRED/);
  assert.match(sql,/revoke all on function public\.powerhouse_linkedin_single_image_binding_v1\(date,text,text,text,text,jsonb,jsonb\) from public, anon, authenticated/);
  assert.match(sql,/LINKEDIN_SINGLE_IMAGE_BINDING_POSITIVE_FIXTURE_FAILED/);
  assert.match(sql,/LINKEDIN_SINGLE_IMAGE_BINDING_NEGATIVE_FIXTURE_FAILED/);
});
