# Gratis adviesgesprek rechtstreeks boeken vanaf Prijzen en navigatie

Status: kandidaat; publicatie en livecontrole moeten nog worden bewezen.

Op Prijzen belooft de gratis kaart een gesprek van dertig minuten, terwijl de knop naar Frisse Blik verwijst. Ook de algemene knop ‘Plan een Frisse Blik’ gaat naar die pagina en vormt daar een zelfverwijzing. De eerdere wijziging in [PR #6362](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6362) voegde alleen een directe boekingsknop toe aan het aanbodblok op Frisse Blik.

Deze vervolgwijziging geeft de gratis prijzenkaart en de bekende gespreksknoppen in de gedeelde navigatie de tekst **‘Plan gratis adviesgesprek (30 min)’**. Zij openen rechtstreeks dezelfde [Calendly-afspraak als de zelfscan](https://calendly.com/arthur-prinsen/adviesgesprek-slimmer-geregeld). De Engelse tekst luidt ‘Book a free consultation (30 min)’.

De correctie zit in de bestaande generator, de gedeelde finalizer en de bestaande stap na het maken van de taalversies. Daardoor herstellen ook eerder gegenereerde prijzenblokken en Engelse navigatie. Op de aangepaste externe boekingslinks vervalt de interne `data-view`-route. De bestaande meetmarkering wordt `adviesgesprek`; dit voegt geen boekingsbewijs toe.

De gratis zelfscan, de betaalde Bedrijfsgeheugen Scan van € 2.950 en het rapportformulier houden hun eigen bestemming en toestemming. Informatielinks naar Frisse Blik, links naar het rapportanker en andere externe links worden niet omgezet.

## Controle

De bestaande pricing- en coherence-opdrachten zijn uitgevoerd op geïsoleerde fixtures voor Nederlands en Engels. Vier tests slagen, zonder fouten of overgeslagen tests. Zij controleren de directe afspraaklink, de tekst, verwijderde interne routering, de aparte betaalde scan, behoud van rapport- en toestemmingsmarkup en dezelfde uitkomst bij een tweede uitvoering.

```sh
node --test tests/final-site-navigation-contract.test.mjs tests/brain-pricing-primary-cta-last-writer-v1.test.mjs
```

Dit is gerichte lokale controle. De volledige websitebuild, verplichte controles op de kandidaatcommit, beschermde release en livecontrole blijven afzonderlijke stappen. Er zijn geen gemiste boekingen vastgesteld en er is geen conversiestijging gemeten.

## Oorspronkelijke opdracht

Deze afgebakende aanvulling hoort bij [groeiopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en [incident #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198). De eerdere verplichting `growth|cro|frisse-blik-direct-consultation|20261205-v1` heeft de status FULFILLED voor de eerdere scope. Deze resterende prijzen- en navigatiecorrectie gebruikt `growth|cro|pricing-consultation-navigation|20261207-v1` en verandert die eerdere terminale registratie niet.
