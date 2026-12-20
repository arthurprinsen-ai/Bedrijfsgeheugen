# Meet persoonlijke LinkedIn-impressies en commentaren per geverifieerde post

Parent #4198. Fingerprint `linkedin|personal-member-analytics|exact-lifetime-totals|20261220-v1`.

De oorspronkelijke bg-social-metrics-sync las uitsluitend reacties. De productieverbinding mist r_member_postAnalytics. Houd dezelfde accountbinding en zesuursmeting. Alleen na bevestigde toestemming voor de juiste auteur worden IMPRESSION en COMMENT als afzonderlijke cumulatieve aantallen gelezen. Geen inhoud van commentaren, nieuwe publisher, extra planning of wijziging van OAuth. Een ontbrekend veld blijft onbekend. Behoud gedeeltelijke kwaliteit. De bestaande meetagent vergelijkt uitsluitend dezelfde meetreikwijdte en leeftijd op 24, 48, 72 en 168 uur.

Regressie via `node --test tests/brain-personal-member-analytics-20261220.test.mjs` met vier geslaagde tests voor toestemming, identiteit, nul, onvolledige antwoorden en fouten. Controleer in productie de versie, de scope-uitkomst en de exacte provider-ID in social_metric_snapshots. Bevestig beide velden pas na echte onafhankelijke readback. Terugdraaien via beschermde revert. Geen wijziging van #4661 of #6563.
