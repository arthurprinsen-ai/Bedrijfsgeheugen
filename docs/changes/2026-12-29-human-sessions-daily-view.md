# Human sessions per day, with the measurement epoch

Source: our own measurement on 2026-12-29 (`bg_interacties`, `is_robot` not true).

The 30-day count of "human" sessions was 2,887. Of those, 2,798 fall on 29 Nov to 15 Dec, a cluster of about 150 single-event direct desktop sessions a day. It stopped on 16 Dec, when measurement v6 started excluding WebDriver. From 16 Dec to 28 Dec: 89 sessions, 37 engaged, 7 qualified (two pages and engaged). The earlier note that a cluster "escapes the robot flag" was therefore mostly a mixed-epoch reading.

New read model `public.powerhouse_human_sessions_daily_v1` (service role only): per Amsterdam day the human-flagged, multi-page, engaged, qualified and single-event idle sessions, plus `filter_v6_active`. No data and no writer change.

Metric: qualified human sessions per 14 days, trusted epoch only. Review 2027-01-12. This changes how traffic is read, not how much there is; no effect on visits or revenue is claimed.
