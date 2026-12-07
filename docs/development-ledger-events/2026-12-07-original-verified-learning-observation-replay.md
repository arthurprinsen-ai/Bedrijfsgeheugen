# Oorspronkelijke learning-overdracht verwerkt latere exacte meetbronnen

Parent: [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900). Gerelateerd: [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).

De oorspronkelijke effectevaluator en beschrijvende observatieproducer delen een applicationstatus. Zodra een eerdere beoordeling die application `VERIFIED` maakt, sluit de producer latere authentieke meetbronnen uit. De primaire consumer blijft terecht exact brongebonden. De secundaire auditor verlangt daarnaast nog een oudere statusprefix, ook wanneer een nieuw exact ontvangstbewijs bestaat.

Deze kandidaat laat uitsluitend `VERIFIED` aanvullend toe tot de bestaande begrensde beschrijvende producer en erkent die status in de oorspronkelijke auditor alleen met de nieuwste exacte evaluatie. Alle bron-, provider-, author-, role-, tijd-, metric-, dedup- en uitvoeringsgrenzen blijven behouden. Bestaande effecten, geverifieerde applications, eerdere receipts en `PROVEN` learning worden niet herschreven.

De PostgreSQL-regressie reproduceerde eerst de ontbrekende late receipt; de auditorregressie reproduceerde eerst de onterechte ACK-blokkade. De kandidaat wordt afzonderlijk getoetst op de oorspronkelijke bounds, negatieve brongevallen, immutabiliteit, rechten en herhaling. De tests gebruiken synthetische fixtures.

De oorspronkelijke productiecontrole moet daarnaast de werkelijk uitgepakte gedeelde helper bewijzen. De bestaande read-only download wordt voor de oorspronkelijke metrics-functie begrensd door twee identieke actieve provideridentiteiten. Entry- en helperbytes moeten exact bij de beschermde checkout passen; de positieve receipt verschijnt pas na volledige convergence. Een echte regressie van de oorspronkelijke vergelijkingsbranch toont dat een oude helper eerder door een identieke entrypoint verborgen kon blijven. De service-only SQL-rechten zijn expliciet behouden.

Machineleesbare preventieregel: `brain/learning/2026-12-07-original-verified-learning-observation-replay.json`. Technische toelichting: `docs/changes/2026-12-07-original-verified-learning-observation-replay.md`.

Status: kandidaat voor de bestaande beschermde releaseketen. Native providerreadback, werkelijk uitgevoerde bronverwerking en exacte oorspronkelijke consumerontvangst blijven vereist; er wordt geen productie-uitkomst vooruitgelopen.
