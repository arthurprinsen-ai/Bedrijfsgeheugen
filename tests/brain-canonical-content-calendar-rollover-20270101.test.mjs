import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sql = readFileSync('supabase/migrations/20270101000001_canonical_content_calendar_rollover_v1.sql','utf8');
const parts = sql.split('$function$');
assert.equal(parts.length,3);
const body = parts[1];
const seedStart = body.indexOf(" -- Only today's missing canonical slot");
const seedEnd = body.indexOf(' insert into public.content_publication_obligations(');
assert.ok(seedStart >= 0 && seedEnd > seedStart);
const seed = body.slice(seedStart,seedEnd);
const reconstructed = body.replace(seed,'').replace("\n v_day date := (timezone('Europe/Amsterdam',now()))::date;",'');
const md5 = s => createHash('md5').update(s).digest('hex');
const originalHash = 'd6c5580891a272dd8bb357a102ddce61';

test('patch retains the exact original canonical obligation sync, including conflict handling and count semantics',()=>{
  assert.equal(md5(reconstructed),originalHash);
  assert.match(sql,/CANONICAL_CONTENT_CALENDAR_SOURCE_DRIFT/);
  assert.match(sql,/CANONICAL_CONTENT_CALENDAR_POSTFLIGHT_BODY_DRIFT/);
  assert.ok(sql.includes(md5(body)));
});
test('same server-only function authority, no new public access or writable API',()=>{
  assert.match(parts[0],/SECURITY DEFINER\s+SET search_path TO 'public'/i);
  for(const block of [sql.split('$preflight$')[1],sql.split('$postflight$')[1]]) {
    assert.match(block,/pg_catalog\.pg_get_userbyid\(p\.proowner\)='postgres'/);
    assert.match(block,/p\.prosecdef and p\.provolatile='v'/);
    assert.match(block,/p\.pronargdefaults=2/);
    assert.match(block,/p\.proconfig=array\['search_path=public'\]/);
    assert.match(block,/count\(\*\) from pg_catalog\.aclexplode\(p\.proacl\)\)=2/);
    assert.match(block,/not a\.is_grantable and a\.privilege_type='EXECUTE'/);
  }
  assert.match(sql,/revoke all on function public\.sync_content_publication_obligations\(date,date\) from public, anon, authenticated/i);
  assert.match(sql,/grant execute on function public\.sync_content_publication_obligations\(date,date\) to service_role/i);
  assert.equal((sql.match(/CREATE OR REPLACE FUNCTION/ig)||[]).length,1);
});
test('only the current Amsterdam date after the original plan ends is eligible; no arbitrary backfill or future pre-seeding',()=>{
  assert.match(body,/v_day date := \(timezone\('Europe\/Amsterdam',now\(\)\)\)::date/);
  assert.match(seed,/if v_day >= date '2027-01-01' and v_day between p_from and p_to then/);
  assert.match(seed,/from \(select v_day as calendar_date\) as calendar_days/);
  assert.match(seed,/p\.calendar_date::timestamp at time zone 'Europe\/Amsterdam','PLANNED'/);
  assert.doesNotMatch(seed,/generate_series|current_date|interval\s+'\d+ day/i);
});
test('existing calendar and orphan obligation remain protected, including concurrent same-key retries',()=>{
  assert.match(seed,/where not exists \(\s*select 1 from public\.social_experiments e where e\.tenant_id='canonical' and e\.calendar_date=v_day/);
  assert.match(seed,/and not exists \(\s*select 1 from public\.content_publication_obligations o\s*where o\.tenant_id='canonical' and o\.publication_date=v_day/);
  assert.match(seed,/on conflict \(tenant_id,experiment_id\) do nothing/);
  assert.match(seed,/raise exception 'CANONICAL_CONTENT_CALENDAR_SOURCE_CONFLICT'/);
  assert.doesNotMatch(seed,/\bupdate\b|\bdelete\b|\btruncate\b/i);
});
test('only the intended calendar planning columns are written, no synthetic approval, provider or outcomes',()=>{
  const writable=seed.match(/insert into public\.social_experiments\(([\s\S]*?)\)\s*select/i)[1].replace(/\s/g,'').split(',');
  assert.deepEqual(writable,['tenant_id','experiment_id','hypothesis','primary_metric','comparison_scope','started_at','status','recipe','source_signals','commercial_hypothesis','target_channels','calendar_date']);
  assert.match(seed,/'canonical',p\.experiment_id/);
  assert.match(seed,/'\["linkedin_personal","linkedin_company","instagram","blog"\]'::jsonb/);
  assert.match(seed,/on conflict \(tenant_id,experiment_id\) do nothing/);
  assert.doesNotMatch(seed,/\b(?:LIVE_PROVEN|PUBLISHED|MEASURED|LEARNED|APPROVED)\b/);
});
test('retains the original source categories, adaptive guardrails, and controlled experiment intent',()=>{
  const families = seed.match(/\(array\[([^\]]+)\]\)\[1\+\(day_index%14\)\]/)[1].match(/'([^']+)'/g).map(s=>s.slice(1,-1));
  assert.deepEqual(families,['standup_recognition','latent_problem_activation','diagnostic_fomo','proof_case','carousel_practical','seo_opportunity','offer_ladder','authority_contrarian','category_entry_point','mental_availability','social_proof','loss_framing','friction_reduction','distinctive_asset']);
  assert.match(seed,/calendar_date-date '2026-09-12'/);
  assert.match(seed,/case when day_index%5=0 then 'EXPLORE' else 'EXPLOIT' end/);
  for (const phrase of ['generate_near_publish_from_latest_learning','no_fake_scarcity','no_fake_social_proof','no_fabricated_authority','no_deceptive_dark_patterns','provider_readback_required','learning_writeback_required']) assert.ok(seed.includes(phrase),phrase);
  assert.doesNotMatch(seed,/controlled_only|previous_post_id|published_at/);
});
test('no deployment-time materialization or side effect; existing reconciliation is the only caller',()=>{
  assert.doesNotMatch(parts[2],/\b(?:select|perform)\s+public\.sync_content_publication_obligations\s*\(/i);
  assert.doesNotMatch(sql,/cron\.schedule|net\.http|http_post|pg_net|vault\./i);
});

// Native Supabase Preview SQLSTATE 42601: the dollar-quoted function definition
// must terminate as a top-level statement before the following ACL statements.
test('all three dollar-quoted DDL blocks have a separate outer SQL terminator',()=>{
  for(const tag of ['$preflight$','$function$','$postflight$']) {
    const chunks=sql.split(tag);
    assert.equal(chunks.length,3,tag);
    assert.match(chunks[2],/^;(?=\s|$)/,tag+' outer delimiter');
  }
  assert.match(parts[2],/^;\s*revoke all on function/i);
});
