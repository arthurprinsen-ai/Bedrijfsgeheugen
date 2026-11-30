# Website checks stop downloading assets from production

**Measured** (29 Nov 18:30Z to 30 Nov 07:40Z): the hero video fix of 29 November showed no reduction. Headless Chrome 149 (Playwright 1.61.0, the website lane) made 531k requests and 7.5 GB, with `http://127.0.0.1:4173/` and the production stylesheet as main referrers.

**Cause**: the local candidate links to production asset URLs, and request interception disables the browser cache.

**Change**: `serveHeavyMediaLocally` serves production asset URLs from the checkout for local pages, and can reuse a production asset once per process for checks that do not measure loading. Fresh-context CLS gates against production stay cold.

**Effect on test results**: local candidates now render their own CSS and scripts. Fonts behave as before (production font URLs fail from 127.0.0.1), now without downloading them.

**Open finding**: the local gate therefore renders fallback fonts and does not see font-swap layout shift. With real fonts, `/en/company-brain`, `/en/help` and `/en/waarom-ai-projecten-mislukken` measured CLS 0.242 to 0.344 on tablet (PR 6252, first run). That needs its own fix.

**Not covered**: headless Chrome 158 traffic from outside the repository workflows, and non-browser downloads.
