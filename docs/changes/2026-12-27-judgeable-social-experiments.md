# Alleen proeven starten die te beoordelen zijn — 27 december 2026

Parent #4198. Fingerprint `powerhouse|social-learning|experiment-started-that-cannot-be-judged|20261227-v1`. Vervolg op #6715.

**Oorzaak:** de LinkedIn-lus startte proeven die alleen konden verlopen.
- **Persoonlijk:** de variant wordt niet aan de schrijver doorgegeven en de beoordeling telt alleen bedrijfsposts.
- **Bedrijfspagina:** de beoordeling eist 4 gemeten vergelijkingsposts. In 28 dagen was er 1.

**Herstel:** de lus meldt nu `ALLEEN_OBSERVATIE` voor persoonlijke posts en `BASISLIJN_ONVOLDOENDE` zolang er te weinig gemeten bedrijfsposts zijn. De bestaande analyse van persoonlijke posts blijft lopen.

**Gevolg:** zonder lopende LinkedIn-proef krijgen de bestaande dagelijkse schrijfvarianten weer ruimte. Hun eigen regels en controles gelden onverkort.

**Ongewijzigd:** de beoordeling, het minimum van 4 posts, lopende proeven en alle bestaande rijen.

**Bewijs vooraf:** PostgreSQL 16 met de productiefunctie. Vóór de wijziging startte met 1 vergelijkingspost een proef, erna niet. Met 4 posts start er wel een. Een lopende proef blijft lopen en een tweede toepassing stopt.

**Terugdraaien:** beschermde revert plus een migratie met de vorige functietekst.
