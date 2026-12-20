# Review bij #4661, #4198 en #4900

De bestaande writer krijgt een voorstel voor onafhankelijke toelating en herstel. De groeicyclus controleert de minimale hoeveelheid bewijs voor voorstellen. De lokale tests gebruiken fixtures. De migraties, providerbevoegdheid, productie en verwerking van uitkomsten blijven onbewezen. Terugdraaien kan vóór vrijgave door de kandidaat te sluiten zonder de migraties toe te passen.

Op 20 december is binnen dezelfde PR de NL-prijzenmodule standaard uitgezet gekoppeld. De alleen-lezen bevinding over de voor/na-beoordelaar leidde tot een blokkade van controlled_only in het register en in Heartbeat. Lokale regressie toont dat een gewone proef nog kan afronden. Provideractivering, uitkomsten, ACK en toepassing van learning staan open.
