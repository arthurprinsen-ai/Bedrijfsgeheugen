# Review bij #4661, #4198 en #4900

De bestaande writer krijgt een voorstel voor onafhankelijke toelating en herstel. De groeicyclus controleert de minimale hoeveelheid bewijs voor voorstellen. De lokale tests gebruiken fixtures. De migraties, providerbevoegdheid, productie en verwerking van uitkomsten blijven onbewezen. Terugdraaien kan vóór vrijgave door de kandidaat te sluiten zonder de migraties toe te passen.

Op 20 december is binnen dezelfde PR de NL-prijzenmodule standaard uitgezet gekoppeld. De alleen-lezen bevinding over de voor/na-beoordelaar leidde tot een blokkade van controlled_only in het register en in Heartbeat. Lokale regressie toont dat een gewone proef nog kan afronden. Provideractivering, uitkomsten, ACK en toepassing van learning staan open.

20 december 2026 · #6563. Volgens de cataloguscontrole van de eigenaar ontbraken cro_controlled_proposal_only en bg_keep_controlled_scope ondanks een groene preview op b8ca06a. Versie 20261219180000 was al toegepast. Deze versie is bytegelijk teruggezet naar b04f880f0. Alleen de controle en bijbehorende triggerfunctie en trigger verhuizen naar transactie 20261220091500. De lokale upgrade controleert pg_catalog, de ongewijzigde RPC, terugdraaien bij een conflicterende rij en het gedrag van gewone proeven. Verificatie in de bijgewerkte providercatalogus staat open.
