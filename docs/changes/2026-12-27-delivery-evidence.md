# Delivery evidence is read back every hour

Obligation: `powerhouse|delivery-evidence|registered-source-without-writer|20261227-v1`

## What was wrong

`github-delivery` and `netlify-production` are required evidence sources with a limit of 6 hours. Nothing in the repo wrote them. Agent sessions added 27 rows by hand, the last on 25 November, so both sources were stale for a month.

## What changes

The existing hourly function `powerhouse-visual-assurance-sync` also reads both sources, after its own response.

- GitHub: the commit on protected main, its merged pull request and the latest result of each required check.
- Netlify: `release.json` on the public site, the same file on the permanent deploy address, the homepage, and whether the live commit is on main.

Incomplete or contradictory data writes nothing. The source then goes stale after 6 hours, which is correct. The reason is in the function log under `DELIVERY_EVIDENCE`.

## Why this scheduler

GitHub starts its hourly workflows late here: the Repository Janitor had gaps up to 21 hours in December. Supabase cron ran this function 168 of 168 hours in the last week. No new schedule, table, secret or permission is added.

## Limits

- The two sources feed the evidence coverage views. `powerhouse_full_cycle_production_proof` reads only `gmail` from that view, so this change does not turn that loop green.
- Being behind main is recorded, not judged: changes without site impact do not deploy.

Rollback: protected revert.
