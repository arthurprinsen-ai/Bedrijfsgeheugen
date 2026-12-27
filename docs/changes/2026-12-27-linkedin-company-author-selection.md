# Eigen bedrijfspagina kiezen als er twee beheerd worden — 27 december 2026

Parent #4198. Fingerprint `powerhouse|linkedin|second-page-makes-author-ambiguous|20261227-v1`.

**Gemeten:** 19:39 UTC, `COMPOSIO_LINKEDIN_COMPANY_AUTHOR_AMBIGUOUS` op de post van vandaag. Zichtbaar geworden doordat #6710 de laatste controle bewaart.

**Oorzaak:** de publisher eiste precies één bekende pagina. Noemt LinkedIn de tweede beheerde pagina eerst, dan staan er twee en mislukt elke controle en publicatie.

**Herstel:** de ingestelde eigen pagina wordt gekozen, alleen na haar eigen geslaagde beheerderscontrole. Zonder die controle blijft het dubbelzinnig en stopt de publicatie. De databasebewaking op de eigen pagina is ongewijzigd.

**Open:** bewijs uit de gewone controle en de geplande post van 28 december.
