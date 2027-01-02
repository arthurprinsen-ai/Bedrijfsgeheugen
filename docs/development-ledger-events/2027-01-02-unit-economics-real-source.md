# 2027-01-02 — unit economics real source

- Owner: agent cfo; existing views only, no new table, scheduler or writer.
- Root cause: filter on a status the table check forbids, and costs read from the wrong place.
- Action: migration `20270102180000_unit_economics_real_source_v1.sql` corrects the source, keeps unknown as NULL and counts only rows with a cost in the cfo handoff.
- Evidence: `tests/brain-unit-economics-real-source-20270102.test.mjs`; the new select ran read-only against production before delivery. Live readback still due.
