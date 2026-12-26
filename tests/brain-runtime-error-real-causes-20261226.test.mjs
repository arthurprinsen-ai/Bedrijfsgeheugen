import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sql=readFileSync('supabase/migrations/20261226180000_runtime_error_real_causes_v1.sql','utf8');
const workflow=readFileSync('.github/workflows/powerhouse-daily-blog.yml','utf8');
const view=sql.slice(sql.indexOf('create or replace view public.powerhouse_buying_window_v2'),sql.indexOf('revoke all on public.powerhouse_buying_window_v2'));

test('a person is found through one keyed join, never by scanning contacts per opportunity',()=>{
  assert.doesNotMatch(view,/person_key = o\.person_key OR/i);
  assert.match(view,/person_match AS MATERIALIZED/);
  assert.match(view,/DISTINCT ON \(l\.lookup_key\)/);
  assert.match(view,/last_relevant_at DESC NULLS LAST/);
  assert.match(view,/LEFT JOIN person_match p ON p\.lookup_key = o\.person_key/);
  assert.match(sql,/revoke all on public\.powerhouse_buying_window_v2 from public, anon, authenticated/);
});
test('only a verified consent boundary leaves the error state; other source failures stay errors',()=>{
  assert.match(sql,/in \('HEALTHY','CONSENT_LIMITED'\) then 'observed' else 'error'/);
  assert.doesNotMatch(sql,/'RECOVERY_DUE'|'PRODUCER_OR_INGEST_GAP'/);
  assert.match(sql,/operational_state='CONSENT_LIMITED'\) then 'waarschuwing'/);
});
test('a skipped day needs a reason, a decision date and no provider id',()=>{
  const rule=sql.slice(sql.indexOf("if r.status='SKIPPED'"),sql.indexOf("v_stage:='OWNER_DECIDED_NO_PUBLICATION'"));
  for(const part of ["nullif(r.external_id,'') is null","no_publish_reason","decided_at"])assert.ok(rule.includes(part),part);
  assert.doesNotMatch(sql,/update public\.content_publication_obligations|insert into public\.powerhouse_runtime_events/i);
});
test('the migration stops on drift instead of overwriting a newer definition',()=>{
  assert.match(sql,/RUNTIME_PATCH_ANCHOR_DRIFT/);
  assert.match(sql,/RUNTIME_PATCH_FUNCTION_MISSING/);
});
test('the hourly blog run also proves blogs that merged after their own date',()=>{
  const step=workflow.slice(workflow.indexOf('- name: Reconcile merged daily blog only after'),workflow.indexOf('security_export_probe:'));
  assert.match(step,/for offset in 1 2 3 4 5 6 7; do/);
  assert.match(step,/reconcile-merged-blog-live\.mjs "\$RECENT_DATE" \|\| echo "::warning::/);
  assert.ok(step.indexOf('"$BUSINESS_DATE"\n')<step.indexOf('"$RECENT_DATE"'));
});
