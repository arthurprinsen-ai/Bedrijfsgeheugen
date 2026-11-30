#!/usr/bin/env bash
# Behaviour replay of the artifact identity gate on synthetic rows. Needs DATABASE_URL of a throwaway database.
set -euo pipefail
cd "$(dirname "$0")/.."
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
create schema if not exists public;
create or replace function public.powerhouse_jsonb_object_v1(v jsonb) returns jsonb language sql immutable as $$ select case when jsonb_typeof(v)='object' then v else '{}'::jsonb end $$;
create or replace function public.powerhouse_jsonb_true(v jsonb,k text) returns boolean language sql immutable as $$ select v->>k='true' $$;
create table public.powerhouse_content_artifacts(run_date date, channel text, body text, status text, generation_evidence jsonb);
create table public.powerhouse_channel_decisions(run_date date, channel text, delivery_evidence jsonb);
SQL
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f supabase/migrations/20261130111100_linkedin_personal_founder_perspective_artifact_gate_v1.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
create trigger gate before insert or update on public.powerhouse_content_artifacts
  for each row execute function public.enforce_linkedin_personal_artifact_identity_gate_v3();
create function pg_temp.evidence() returns jsonb language sql as $$ select jsonb_build_object('identity_gate_evidence', jsonb_build_object(
  'personal_founder_perspective_verified',true,'personal_founder_perspective_policy','personal-linkedin-trusted-advisor-perspective-v1',
  'founder_view_event_verified',true,'founder_view_event_kind','direct_user_stated_design_preference','source_backed',true,
  'personal_truth_verified',true,'arthur_anchor_verified',true,'first_person_claims_verified',true,'source_kind','verified_personal_source',
  'source_text',repeat('synthetic source ',6),'source_lineage',jsonb_build_array('chat-history:user-fact:synthetic'),
  'sensitive_private_detail',false,'research_claims_present',false,'corporate_voice',false,'company_page_interchangeable',false)) $$;
create function pg_temp.review(body text) returns jsonb language sql as $$ select jsonb_build_object('independent_final_review_verified',true,
  'review_status',200,'pre_publish_gate','passed','reviewed_text_hash',encode(sha256(convert_to(body,'UTF8')),'hex')) $$;
create function pg_temp.expect_blocked(p_date date, p_body text, p_evidence jsonb, label text) returns void language plpgsql as $$
begin
  begin
    insert into public.powerhouse_content_artifacts values (p_date,'linkedin_personal',p_body,'published',p_evidence);
  exception when raise_exception then return;
  end;
  raise exception 'EXPECTED_BLOCK: %', label;
end $$;
insert into public.powerhouse_channel_decisions values ('2030-01-01','linkedin_personal',pg_temp.review('reviewed text'));
insert into public.powerhouse_content_artifacts values ('2030-01-01','linkedin_personal','reviewed text','published',pg_temp.evidence());
select pg_temp.expect_blocked('2030-01-02','reviewed text',pg_temp.evidence(),'no review receipt');
select pg_temp.expect_blocked('2030-01-01','edited after review',pg_temp.evidence(),'text differs from review');
select pg_temp.expect_blocked('2030-01-01','reviewed text',jsonb_set(pg_temp.evidence(),'{identity_gate_evidence,source_lineage}','["bg_externe_signalen:1"]'),'no user fact');
select pg_temp.expect_blocked('2030-01-01','reviewed text',jsonb_set(pg_temp.evidence(),'{identity_gate_evidence,corporate_voice}','true'),'corporate voice');
select pg_temp.expect_blocked('2030-01-01','reviewed text',jsonb_set(pg_temp.evidence(),'{identity_gate_evidence,sensitive_private_detail}','true'),'sensitive detail');
select pg_temp.expect_blocked('2030-01-01','reviewed text','{"identity_gate_evidence":{"personal_truth_verified":true}}','source flag only');
SQL
echo "LINKEDIN_FOUNDER_PERSPECTIVE_GATE_REPLAY_PASS"
