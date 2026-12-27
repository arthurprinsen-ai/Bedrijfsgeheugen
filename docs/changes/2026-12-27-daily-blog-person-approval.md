# Dagblog wacht op goedkeuring door een persoon — 27 december 2026

Parent #4198. Fingerprint `powerhouse|publishing|daily-blog-held-for-person-approval|20261227-v1`. Draait #6702 terug.

**Gemeten:** GitHub weigerde het samenvoegen van PR #6690 vier keer, met alle vier de verplichte controles groen.

**Oorzaak:** de branch is het laatst bijgewerkt door `github-actions[bot]`. GitHub houdt de gewone PR-controles dan vast (`action_required`) tot een persoon ze goedkeurt. Zelf gestarte controles heffen dat niet op.

**Wat verandert:** de samenvoegstap van #6702 gaat eruit. Die ging uit van een verkeerde oorzaak en gaf elke run een foutmelding.

**Werkwijze:** een persoon keurt de controles op de blog-PR goed ("Approve and run workflows"). Daarna voegt GitHub automatisch samen.
