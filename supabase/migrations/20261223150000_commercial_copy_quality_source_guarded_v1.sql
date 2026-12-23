-- The registered regression guard for this exact escaped defect has existed since
-- PR #6094 (merged 2026-11-21), but the source row was never moved on. It kept the
-- daily innovation reconciliation red. Status becomes 'guarded', NOT 'verified':
-- no commercial e-mail has been sent since the fix, so a live effect is unproven.
-- Exact fingerprint and exact previous state only; a no-op everywhere else.
update public.powerhouse_quality_events
set status = 'guarded',
    performance_evidence = coalesce(performance_evidence, '{}'::jsonb) || jsonb_build_object(
      'remediation_state', 'GUARD_LIVE_EFFECT_UNPROVEN',
      'guard_merge_commit', 'a9ddfea2058ecc92d39179df61a617ec5685fed7',
      'guard_live_readback', jsonb_build_object(
        'checked_on', '2026-12-23',
        'powerhouse-autonomous-outreach', 'v1196 byte-identical to main',
        'powerhouse-commercial-message-composer', 'v864 byte-identical to main'),
      'commercial_emails_sent_since_guard', 0,
      'live_effect_verified', false),
    fault_injection_evidence = coalesce(fault_injection_evidence, '{}'::jsonb) || jsonb_build_object(
      'historical_replay', jsonb_build_object(
        'checked_on', '2026-12-23',
        'sent_messages_with_internal_labels', 8,
        'blocked_by_live_guard', 8,
        'regression_test', 'tests/brain-outreach-human-intent-quality-20261121.test.mjs',
        'regression_tests_passed', 15)),
    updated_at = now()
where fingerprint = 'powerhouse-commercial-email-human-intent-leak-20261121-v1'
  and status = 'guard_required'
  and regression_guard_ref like '%tests/brain-outreach-human-intent-quality-20261121.test.mjs%';
