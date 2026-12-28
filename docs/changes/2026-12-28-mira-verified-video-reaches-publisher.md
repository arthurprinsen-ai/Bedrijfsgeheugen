# Mira: a verified video reaches the publisher

On 28 December a video was verified at 08:52, but nothing followed. Three faults sat behind each other, hidden because no video had passed since this route was built:

1. The day decision is taken around midnight, before the video exists, and became "hold". The hourly loop never reconsidered it. LinkedIn had such a retry, Instagram did not.
2. The orchestrator was not allowed to read `powerhouse_mira_problem_lineage_v1` and `powerhouse_instagram_media_jobs_v1` (`DB_TABLE_REJECTED`).
3. The database returns a date object. The lineage check compares text, so it would always report a conflict.

Change: the loop wakes the same orchestrator once the exact video is verified and no earlier post is possible. Both tables are readable, not writable. The date is normalised to a calendar day.

Checked by replaying the real rows of 28 December through the resolver, the caption check and the media binding. A test now compares every table used with the allowlist.
Not changed: publication authority, uniqueness, pre-publish review, Meta ID read-back.
