# SEO: lighter pages and complete blog titles

## What was wrong
- A live crawl of 326 pages found 22 Dutch blog articles with a cut-off title, H1 and share title, for example "Op: wat verandert er voor jou?". Searchers cannot tell what such a result is about.
- Build phases added the same stylesheets to a page more than once. `/afas-koppeling` shipped 614 KB of HTML.
- The default share image address redirected on 308 pages.

## What changed
- 22 articles have a complete title of at most 60 characters in the article, blog index, RSS, JSON-LD and breadcrumb, with English entries.
- The SEO normalize step keeps one copy of each identical stylesheet (the last one, so the cascade is unchanged) and points share images at the final file.
- The SEO gate now fails on a repeated stylesheet and on a broken or redirecting share image.

## Proof (local build)
- Gate: 314 pages, 0 findings. `/afas-koppeling` 614 KB to 410 KB; build output 418 MB to 357 MB.
- Computed styles and element boxes compared on 14 routes, desktop and mobile: no differences.

## Not solved here
- Mobile speed score measured at 0.74 with a largest paint of 4.6 s (DataForSEO Lighthouse, before this change).
- Several Twinfield mobile payment articles compete for the same search intent.
- Two CPNL articles still mention the deadline of 6 October 2026, which has passed.
