# Blog layout shift on tablet

**What:** `assets/rituals-belevenis.css` gets the metric-matched Instrument Sans fallbacks in `--rit-sans`, and the date in the author block gets its own line. The stylesheet version is bumped.

**Why:** the daily blog of 17 December (PR #6523) stayed red: tablet CLS 0.144-0.146, limit 0.100. The threshold is unchanged.

**Measured:** 63 blog pages, three screen sizes, delayed fonts: maximum 0.054.

**Open:** after merge, update PR #6523 and confirm that it publishes.
