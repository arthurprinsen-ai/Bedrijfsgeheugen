# Onafhankelijke kanaaloverdrachten in de oorspronkelijke reconciler

Onder [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198) corrigeert deze kandidaat de transactiescope van de bestaande dagelijkse contentreconciler.

## Probleem

De reconciler verwerkt onafhankelijke kanalen in één transactie. De bestaande persoonlijke LinkedIn-identiteitsweigering kan daardoor een eerdere geldige bedrijfsoverdracht terugdraaien. De persoonlijke identiteitspoort moet daarbij behouden blijven.

## Wijziging

De bestaande functie krijgt een subtransactie per kanaal. Alleen de exacte bestaande persoonlijke `P0001`-identiteitsweigering wordt lokaal afgehandeld. De geweigerde verplichting blijft ongewijzigd, de tellers van de teruggedraaide kanaalactie worden hersteld, de fout wordt via de bestaande gezondheidsregistratie vastgelegd en de functie rapporteert `ok=false`. Andere SQL- en autorisatiefouten blijven falen.

De migratie is begrensd op de gereviewde oorspronkelijke functiehash en haar exacte nieuwe hash; een onverwachte basis weigert uitvoering. De bestaande identity-trigger en service-only ACL blijven gelden. De migratie doet geen backfill of provideractie.

## Verificatie

De PostgreSQL 17.5-regressie met PGlite 0.3.14 gebruikt uitsluitend synthetische datums en provider-ID's. Zij reproduceert de eerdere rollback, bewaart vijf onafhankelijke bedrijfsidentiteiten, controleert herhaling, tellerherstel, behoud van de persoonlijke identiteitspoort en bestaande ACL, en test dat onbekende exceptions blijven falen. De onafhankelijke review is verwerkt.

Voer de databasecase uit met `ORIGINAL_RECONCILE_TEST_DATABASE_URL` en `psql`, of met een geïsoleerde `ORIGINAL_RECONCILE_TEST_PGLITE_MODULE`. Zonder expliciete databasevoorziening wordt die case overgeslagen; een overgeslagen case levert geen databasebewijs.

## Acceptatie

De kandidaat volgt de bestaande beschermde PR-route met native checks en Supabase-preview. De toegepaste migratielock wordt pas na daadwerkelijke migratiepromotie en onafhankelijke provider-history-readback bijgewerkt. Controleer vervolgens de functiehash, de bestaande ACL en de oorspronkelijke geplande vervolguitvoering. Een beschermde terugdraaimigratie naar de gereviewde eerdere functie is de rollbackroute.

De productie-uitkomst is met deze source-kandidaat nog niet bewezen.
