# Dagblog voegt zichzelf samen — 27 december 2026

> **Teruggedraaid op 27 december 2026.** De oorzaak hieronder klopt niet. Zie `2026-12-27-daily-blog-person-approval.md`.

Parent #4198. Fingerprint `powerhouse|publishing|daily-blog-auto-merge-ignores-dispatched-checks|20261227-v1`. Vervolg op #6633.

**Gemeten:** de blog van 27 december (PR #6690) was om 14:39:51 UTC volledig groen en tot 14:45:29 UTC bij met main, maar werd niet samengevoegd. Automatisch samenvoegen stond aan.

**Oorzaak:** GitHub houdt de gewone PR-controles van een door de bot bijgewerkte branch tegen (`action_required`). De publisher start dezelfde controles zelf, maar GitHub beoordeelt automatisch samenvoegen niet opnieuw als die klaar zijn. De vijf vergeleken eerdere blogs hadden wel gewone PR-controles en gingen binnen enkele seconden door.

**Wat verandert:**
1. De publisher wacht op de vier verplichte controles en voegt daarna zelf samen, op precies de gecontroleerde commit.
2. Schuift main intussen op, dan start dezelfde workflow opnieuw, hoogstens drie keer.
3. Tegenhouden kan nog steeds: sluit de PR, maak er een concept van of zet automatisch samenvoegen uit.

**Ongewijzigd:** de branchbescherming en alle verplichte controles.
