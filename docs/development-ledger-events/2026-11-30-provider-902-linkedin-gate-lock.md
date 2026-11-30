# Provider 902 LinkedIn-gate source-lock reconciliation

#6273 was promoted by the repository automation (BG169) on 30 November and migration 20261130184000/linkedin_personal_founder_perspective_artifact_gate_v1 was applied to production (project adhjwmvyoixzjtmiroln). Read back: migration recorded, the gate function contains the founder-perspective branch. This records exactly that applied identity in supabase/migration-history.lock.json. No SQL is executed or modified. Rollback: revert this commit.

Lesson: a green pull request in this repository can be promoted without a manual merge. A change that must wait for a person must not be left open as a green candidate.
