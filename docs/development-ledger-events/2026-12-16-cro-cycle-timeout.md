# 2026-12-16 CRO cycle stays within the statement timeout

- The weekly cycle failed with HTTP 500 on the 8 second limit; the cron job still reported success.
- Added two indexes and limited the funnel to human sessions (measured 0.4s funnel, 1.1s page figures). The limit is unchanged.
