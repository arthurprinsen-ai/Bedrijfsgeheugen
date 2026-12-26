# De dagblog komt zelf door alle verplichte controles — 26 december 2026

Parent #4198. Fingerprint `delivery|daily-blog|required-codeql-and-branch-sync|20261226-v1`.

**Gemeten:** van 18 tot en met 26 december kwam geen enkele dagblog zelfstandig door de merge. PR #6585 was op alle uitgevoerde controles groen en bleef toch staan.

**Oorzaak:** main eist ook twee CodeQL-controles en een bijgewerkte branch. Op een PR van de Actions-token houdt GitHub CodeQL vast als `action_required`. De publisher startte alleen `test`.

**Wat verandert:** de publisher werkt zijn eigen branch bij en start de ontbrekende CodeQL-controles op dezelfde commit. Een conflict met main stopt de run zichtbaar.

**Ongewijzigd:** branchbescherming, alle controles en auto-merge. Terugdraaien via beschermde revert.
