# Oorspronkelijke SEO-audit bewaart bron, productie-identiteit en fouten

Parent: [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900). Gerelateerd: [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).

Deze kandidaat herstelt de echte newlineverwerking in de bestaande productie-audit. De oorspronkelijke Netlify-pathpolicy blijft beslissen welke governancewijzigingen een reeds gedeployde voorouder toestaan. De checkercommit en de geobserveerde productiecommit krijgen afzonderlijke rapportvelden; ontbrekende of gemengde route-/viewportidentiteit blijft falen.

De bestaande browsersweep neemt alle viewportfouten op in het oorspronkelijke SEO-rapport. De oorspronkelijke workflow bewaart dat exacte openbare diagnostiekartifact ook bij een fout. De SEO-eigenaar, planning, releasebeveiliging en oorspronkelijke consumer blijven behouden. De wijziging claimt geen productie- of consumerbewijs.

De oorspronkelijke CLS-waarneming bewaart nu ook begrensde DOM- en fontcontext van de eerste beschikbare snapshot en de grootste entry, met expliciete timing en weglatingsvelden. Dit voorkomt dat de korte logweergave de relevante bronattributie afkapt. De bestaande gate blijft beslissend; de diagnostiek is geen claim van een gerepareerde layout.

De onafhankelijke review verduidelijkte dat een herbruikbare workflow een andere kandidaat kan uitchecken dan haar triggercommit. De checker leest daarom de echte Git-checkoutidentiteit; een synthetische Git-regressie bewaakt dat verschil. Voor het exacte rapport in `.artifacts` staat hidden-file-upload expliciet aan.

Een echte Git-regressie reproduceert een ownershipweigering voor een checkout met een bekende commit. Alleen bij die exacte weigering binnen dezelfde bestaande Actions-workspace mag één metadata-read die ene directory vertrouwen. Andere fouten blijven onbekend met begrensde diagnostiek. De wijziging schrijft geen Git-configuratie en gebruikt geen trigger-SHA als vervanging. De oorspronkelijke historische containerexception was niet gelogd; de volgende native run moet de werkelijke bronidentiteit bevestigen.

De regressie voert de echte workflow-shellbody met de bestaande pathpolicy uit en controleert de werkelijk gebruikte rapportfunctie met synthetische fixtures. Samen met de bestaande relevante SEO-, attributie-, navigatie- en headline-tests zijn 46 tests geslaagd zonder skips.

De bestaande `tests/brain-mobile-cls-attribution-20261022.test.mjs` is expliciet het achtste kandidaatbestand: zijn bronlimiet volgt het echte contract van tien attributiebronnen. De oorspronkelijke afzonderlijke CLS-failure-if blijft behouden. Deze test staat ook in het machineleesbare replaybereik; de andere twee bestaande preflighttests zijn ongewijzigd.

Machineleesbare preventieregel: `brain/learning/2026-12-07-canonical-seo-proof-identity.json`. Technische toelichting: `docs/changes/2026-12-07-canonical-seo-proof-identity.md`.

Status: kandidaat voor onafhankelijke review en de bestaande beschermde releaseketen. Productieacceptatie vereist een oorspronkelijke audit op stabiele productie en onafhankelijke verificatie van native bron-, artifact-, deployment- en consumerreceipts.
