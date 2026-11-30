import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql=readFileSync(new URL('../supabase/migrations/20261130184000_linkedin_personal_founder_perspective_artifact_gate_v1.sql',import.meta.url),'utf8');

test('historical replay: the founder perspective class is an explicit acceptance path',()=>{
  assert.match(sql,/personal-linkedin-trusted-advisor-perspective-v1/);
  assert.match(sql,/truth_ok or observational_ok or builder_ok or coalesce\(perspective_ok,false\)/);
});

test('shadow: the new path requires an independent review of the exact text',()=>{
  assert.match(sql,/independent_final_review_verified'='true'/);
  assert.match(sql,/review_status'='200'/);
  assert.match(sql,/reviewed_text_hash'=encode\(sha256\(convert_to\(new\.body,'UTF8'\)\),'hex'\)/);
});

test('canary: existing paths and brand blocks are preserved',()=>{
  assert.match(sql,/concrete_personal_anchor/);
  assert.match(sql,/company_page_interchangeable/);
  assert.doesNotMatch(sql,/\b(drop|truncate|delete from)\b/i);
});
