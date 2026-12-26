# De dagblog onthoudt zijn onderwerpen en komt zelf door de controles — 26 december 2026

Parent #4198. Fingerprint `content|daily-blog|topic-memory-and-required-codeql|20261226-v1`.

**Gemeten:** drie blogonderwerpen in 60 dagen. Van 9 tot en met 26 december leverde elke run dezelfde voorspelling als onderwerp. Van 18 tot en met 26 december kwam geen enkele dagblog zelfstandig live.

**Oorzaken**
1. De generator zette elke dag dezelfde beste voorspellingen bovenaan en de keuze keek niet terug.
2. Main eist ook de twee CodeQL-controles en een bijgewerkte branch. De uurlijkse publisher startte alleen `test`.

**Wat verandert**
1. Aanbod en keuze vergelijken onderwerpen op woorden met de laatste 60 dagen. Interne leeronderwerpen zoals "website" zijn geen blogonderwerp.
2. De publisher werkt zijn eigen branch bij en start de ontbrekende CodeQL-controles op dezelfde commit.

**Ongewijzigd:** alle verplichte controles, redactie-eisen en de vetoperiode. Is er geen nieuw onderwerp, dan staat de blog zichtbaar stil.

**Open:** bewijs volgt uit de eerstvolgende dagblog. Terugdraaien via beschermde revert.
