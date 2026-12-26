# 2026-12-26 Portal page sweep on an exact copy

- The 28-page sweep and the three phone widths run on a copy of the exact published commit, inside the CI runner.
- Before use, six program and style files must match production byte for byte. A difference stops the job.
- All other portal tests, the mobile check and the visual check stay on the live site. A 403 there still fails.
- Netlify security is unchanged.

Limit: not every page is opened on the live site any more. `index.html` differs from the copy, because the site build adds language and shell parts; the live tests cover it.

Arthur approved this on 26 December 2026.
