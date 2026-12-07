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
