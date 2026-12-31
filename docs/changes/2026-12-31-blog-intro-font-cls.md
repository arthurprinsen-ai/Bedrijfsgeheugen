# Stable standalone introduction wrapping

Existing incident: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4451. Failed Required browser job: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/52957433907/job/163963910674. PR #6772 failed on an unrelated blog: desktop CLS 0.133964; intro shrank from 146.875 to 117.5px. Threshold unchanged at 0.100.

The shared introduction inherits a stable system font independent of asynchronous webfont availability; width, size, content, and global font-display swap unchanged. Cache version updated. Native Chromium component replay: original source article and rule, 8 inherited font variants at 390/768/1440px, before/after (48 measurements); original max height span 58.75px, candidate 0px, no overflow. This is component evidence, not full-page CI or production proof. The entire native browser sweep and protected release/readback remain required.

Native source regression: all 29 existing and new CLS tests passed (node --test tests/*cls*.test.mjs). No production evidence admitted.
