# 7 december 2026 — prijzenkaart en gespreksnavigatie naar de bestaande afspraak

Status: CANDIDATE. Geen beschermde merge of productiepublicatie geclaimd.

Obligation-ID: growth|cro|pricing-consultation-navigation|20261207-v1
Parent-Obligation: growth|cro|frisse-blik-direct-consultation|20261205-v1
Source-Revision: 6d991c11df58f94a30a7d475153df4a733c047cc

Publieke controle liet zien dat de aanbodknop op Frisse Blik al rechtstreeks naar Calendly verwijst, terwijl de gratis prijzenkaart en algemene gespreksknop nog naar Frisse Blik gaan. De oorzaak ligt in de afzonderlijke generator en gedeelde navigatie buiten de scope van [PR #6362](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6362).

De bestaande prijzenbouwer, gedeelde finalizer en coherence-stap worden aangepast. De bekende boekingsknoppen krijgen de expliciete gratis dertigminutentekst, dezelfde volledige [Calendly-bestemming](https://calendly.com/arthur-prinsen/adviesgesprek-slimmer-geregeld), de bestaande adviesgesprekmarkering en geen interne `data-view`-routering. De statische Engelse tekst staat in de bestaande cache-structuur. De aparte scan- en rapportacties blijven behouden.

Onafhankelijke lokale heruitvoering op 7 december 2026 om 08:34:02 UTC: `node --test tests/final-site-navigation-contract.test.mjs tests/brain-pricing-primary-cta-last-writer-v1.test.mjs` eindigt met exitcode 0; vier tests geslaagd, nul fouten, nul overgeslagen. De tests voeren de echte bestaande pricing- en coherence-CLI uit op fixtures en controleren Nederlands, Engels, behoud van de betaalde scan van € 2.950, rapport- en toestemmingsmarkup, herstel van oude gegenereerde output en idempotentie. Dit bewijst geen volledige websitebuild, live browserinteractie of daadwerkelijke afspraak.

Vervolg binnen dezelfde bestaande releaseketen: verplichte controles op de exacte kandidaatcommit, beschermde merge, exacte Netlify-productie-identiteit, onafhankelijke livecontrole van beide taalversies en oorspronkelijke delivery-/learning-readback. Conversie-effect en nieuwe boekingen blijven NOT_MEASURED. Een technische knopklik is geen Calendly-boeking.

[Groeiopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [Oorspronkelijk incident #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
## Vervolg — bestaande bouwcontracten aangesloten

De eerste kandidaat `525ec21485178279d5e89e5b15ac59bc67c36a59` in [PR #6374](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6374) passeerde admission. De [Required-run](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47782876422) stopte op een verouderde letterlijke sourceassertion over de Nederlandse early return. De [Netlify-preview](https://app.netlify.com/projects/bedrijfsgeheugen/deploys/6b16717c5a470dd58d3fe830) stopte afzonderlijk in `homepage-pricing-cleanup`: de bestaande money-page-poort herkende alleen de interne Frisse Blik-route als primaire conversie.

De Engelse test voert nu de werkelijke heropbouw uit. De bestaande money-page-poort accepteert daarnaast uitsluitend de exacte canonical Calendly-afspraak met primary- en adviesgesprekmarkering. De oorspronkelijke previewfout is lokaal gereproduceerd vóór deze correctie. Op 7 december 2026 om 08:51:11 UTC slagen zestien controles, waaronder de daadwerkelijke bouwvolgorde over negen pagina’s en negatieve gevallen voor contact, betaald aanbod, rapport en onjuist gemarkeerde afspraken. Homepage, vrijblijvende positionering en werkboek blijven bewaakt.

Status blijft CANDIDATE: één gebundelde vervolgcommit op dezelfde PR, daarna nieuwe exacte-head-controles en productie-readback. Geen conversie-effect of boeking geclaimd.

## Vervolg — daadwerkelijke CodeQL-melding hersteld

De tweede kandidaat `710a21450a1cf924fb898c05e5dc70cf53786fb9` behaalde een geslaagde [Netlify-preview](https://app.netlify.com/projects/bedrijfsgeheugen/deploys/6b1674345a470dd58d41ce36). De individuele CodeQL-jobs slaagden, maar de aparte [code-scanningcontrole](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/runs/146512212116) meldde één nieuw high-signaal: een mogelijke race tussen `access(path)` en de prijzenwrite. Daarom is niet tot publicatie overgegaan.

De bestaande generator doet nu de leesbewerking direct en behandelt uitsluitend ENOENT als een ontbrekende optionele pagina. Andere I/O-fouten blijven fouten. Dezelfde zestien controles slagen na deze kleine correctie. De oorspronkelijke scan blijft als bewijs bewaard; een nieuwe scan op de volgende kandidaat moet het herstel bevestigen. Geen dismissal, onderdrukking of aanpassing van beveiligingsregels.
