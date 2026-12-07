# Gratis adviesgesprek rechtstreeks boeken vanaf Prijzen en navigatie

Status: kandidaat; publicatie en livecontrole moeten nog worden bewezen.

Op Prijzen belooft de gratis kaart een gesprek van dertig minuten, terwijl de knop naar Frisse Blik verwijst. Ook de algemene knop ‘Plan een Frisse Blik’ gaat naar die pagina en vormt daar een zelfverwijzing. De eerdere wijziging in [PR #6362](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6362) voegde alleen een directe boekingsknop toe aan het aanbodblok op Frisse Blik.

Deze vervolgwijziging geeft de gratis prijzenkaart en de bekende gespreksknoppen in de gedeelde navigatie de tekst **‘Plan gratis adviesgesprek (30 min)’**. Zij openen rechtstreeks dezelfde [Calendly-afspraak als de zelfscan](https://calendly.com/arthur-prinsen/adviesgesprek-slimmer-geregeld). De Engelse tekst luidt ‘Book a free consultation (30 min)’.

De correctie zit in de bestaande generator, de gedeelde finalizer en de bestaande stap na het maken van de taalversies. Daardoor herstellen ook eerder gegenereerde prijzenblokken en Engelse navigatie. Op de aangepaste externe boekingslinks vervalt de interne `data-view`-route. De bestaande meetmarkering wordt `adviesgesprek`; dit voegt geen boekingsbewijs toe.

De gratis zelfscan, de betaalde Bedrijfsgeheugen Scan van € 2.950 en het rapportformulier houden hun eigen bestemming en toestemming. Informatielinks naar Frisse Blik, links naar het rapportanker en andere externe links worden niet omgezet.

## Controle

De bestaande pricing- en coherence-opdrachten zijn uitgevoerd op geïsoleerde fixtures voor Nederlands en Engels. De eerste vier gerichte tests slagen. Na aansluiting op de bestaande bouwpoort slagen zestien controles, zonder fouten of overgeslagen tests. Zij controleren de directe afspraaklink, de tekst, verwijderde interne routering, de aparte betaalde scan, behoud van rapport- en toestemmingsmarkup en dezelfde uitkomst bij een tweede uitvoering.

```sh
node --test tests/final-site-navigation-contract.test.mjs tests/brain-pricing-primary-cta-last-writer-v1.test.mjs tests/brain-commercial-pricing-last-writer-v1.test.mjs tests/brain-seven-leaks-homepage-build-persistence-v1.test.mjs
```

Dit is gerichte lokale controle. De volledige websitebuild, verplichte controles op de kandidaatcommit, beschermde release en livecontrole blijven afzonderlijke stappen. Er zijn geen gemiste boekingen vastgesteld en er is geen conversiestijging gemeten.

## Oorspronkelijke opdracht

Deze afgebakende aanvulling hoort bij [groeiopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en [incident #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198). De eerdere verplichting `growth|cro|frisse-blik-direct-consultation|20261205-v1` heeft de status FULFILLED voor de eerdere scope. Deze resterende prijzen- en navigatiecorrectie gebruikt `growth|cro|pricing-consultation-navigation|20261207-v1` en verandert die eerdere terminale registratie niet.

## Integratie met de bestaande bouwpoort

De eerste [Required-run](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47782876422) vond een oude test op de letterlijke Nederlandse early return. Die test controleert nu met de echte generator dat een reeds opgebouwde Engelse pagina opnieuw wordt samengesteld. De [previewbuild](https://app.netlify.com/projects/bedrijfsgeheugen/deploys/6b16717c5a470dd58d3fe830) wees daarnaast de genormaliseerde primaire gespreksknop af omdat de bestaande bouwpoort alleen de interne Frisse Blik-route kende.

Dezelfde bouwpoort accepteert nu ook de exacte bestaande Calendly-afspraak, uitsluitend met zowel de primary-markering als de adviesgesprekmarkering. De homepage blijft aan de zelfscan gekoppeld. De tests reproduceren de oorspronkelijke fout en doorlopen daarna de navigatienormalisatie, de echte bouwpoort voor negen pagina’s en de commerciële generator. Een betaald aanbod, rapportanker, andere Calendly-afspraak of ontbrekende markering voldoet niet. De release blijft kandidaat totdat de nieuwe automatische ronde en productiecontrole slagen.

## Bestandsafhandeling

De geslaagde preview op kandidaat `710a214…` werd gevolgd door een [nieuw CodeQL-signaal](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/runs/146512212116) over een afzonderlijke toegangscontrole vóór het lezen en schrijven van het prijzenbestand. De bouwer leest nu rechtstreeks. Alleen een ontbrekend optioneel bestand wordt overgeslagen; andere leesfouten stoppen de bouw. De zestien gerichte tests blijven slagen. De beveiligingsmelding wordt niet onderdrukt en moet door de nieuwe scan als hersteld worden bevestigd.
