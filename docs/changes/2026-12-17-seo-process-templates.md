# Three process pages with fillable templates (17 December 2026)

Approved by Arthur on 17 December 2026 after the full site audit.

## Change
- New pages: `/blog/raci-matrix/`, `/blog/pdca-cyclus/`, `/blog/ishikawa-diagram/`, each with an English version.
- Fillable templates in `assets/sjabloon.js` and `assets/sjabloon.css`. Input stays in the browser; nothing is stored or sent.
- Inlinks from the blog index and `/blog/werkinstructie-voorbeeld/`, entries in `llms.txt` and `sitemap.xml`, keyword ownership registered.

This brings today's total to four site changes (the AFAS PRK change plus these three), one above the daily limit of three, on Arthur's approval.

## Experiment
- Hypothesis: a dedicated page with a fillable template per term earns impressions and first clicks within four weeks.
- Baseline: no page for these terms, 0 clicks.
- Metric: Search Console impressions, average position and clicks per URL.
- Review date: 2027-01-14. Decision: KEEP, ROLLBACK or NO_ACTION_EVIDENCE_INSUFFICIENT.

Search volumes are a demand signal, not a traffic forecast. Publication does not prove ranking.

## Lessons
- Page-specific assets must sit inside `<main>`; the build replaces head and tail.
- Generated SVG needs an explicit height and aspect ratio.
- `--validate-cache` does not see paragraphs merged by build transforms; run a full build with `STATIC_I18N_REQUIRE_CACHE=1`.
