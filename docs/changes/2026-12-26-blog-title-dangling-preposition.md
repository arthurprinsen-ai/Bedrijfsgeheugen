# Blog titles no longer end on a dangling preposition

## What was wrong
- The daily blog publisher shortens a long title to 60 characters. It removed some trailing function words but not "over".
- Three articles (17, 23 and 24 December 2026) have the title "AI koppelen aan je boekhouding: zo houd je controle over". The sentence stops in the middle, and the three articles share one title, which the technical SEO audit reports as duplicate titles.
- Measured on main 0b4649e: 3 of 69 published blog titles end on "over".

## What changed
- `seo_title()` in `tools/site-shell/publish_powerhouse_blog_artifact.py` also removes over, van, naar, bij, door, om, uit, tot and zonder at the end, and a preposition followed by je, jouw, uw, de, het or een.
- A title that fits in 60 characters is untouched ("Offertes opvolgen zonder CRM: zo richt je het in" ends on a separable verb and stays).
- Test: `tests/brain-blog-title-dangling-preposition-20261226.test.mjs`.

## What did not change
- The three live articles, blog index, RSS, JSON-LD and English cache. The shortened title would still be identical for the three articles, so repairing them means choosing which one stays, and that is a content decision.
- No gate, threshold or scheduler.

## Measure
Hypothesis: no newly published title ends on a dangling word. Metric: count of such titles published after 26 December (target 0). Review 13 January 2027. Fewer than 30 new articles is a direction, not a conclusion.
