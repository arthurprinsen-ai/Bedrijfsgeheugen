# Powerhouse experiment-kalender sluit zichzelf

## Doel
Voorkom dat dagelijkse `rci-*` kalenderregels in `social_experiments` eindeloos PLANNED of ACTIVE blijven en de leerlus open blijft.

## Regels
- `rci-*` regels zijn een dagelijkse kalender die `powerhouse-runtime` daily() alleen leest. Zij hebben geen pagina of meetpunt en zijn niet menselijk gepoort.
- `public.powerhouse_close_stale_calendar_experiments_v1()` draait dagelijks (cron `powerhouse-calendar-experiment-closure-daily-v1`): PLANNED ouder dan 1 dag en ACTIVE zonder meetpunt na 14 dagen worden `INSUFFICIENT_EVIDENCE` met `besluit`.
- Het `besluit` zegt wat er echt gebeurde (sinds 2 januari 2027): `dubbele_kalenderregel` (kopie van een canonieke regel), `uitgevoerd_zonder_meetpunt` (er is gepubliceerd, maar niets te beslissen) of `verlopen_zonder_uitvoering` (geen enkel publicatiebewijs). Geen van drie is winst of verlies. De vorige waarde staat in `resultaat.closure_truth_v1`.
- Een ander experiment dat `PLANNED` bleef, nooit is goedgekeurd of gestart en waarvan de hele geplande looptijd voorbij is, sluit als `verlopen_zonder_uitvoering`. Goedgekeurde, lopende en `controlled_only`-experimenten blijven staan.
- A/B-experimenten met pagina en meetpunt blijven menselijk gepoort via `bg_experiment_actie` (goedkeuren, afwijzen, besluiten). Nooit bulk-activeren.
- Controle: `select * from public.powerhouse_calendar_experiment_staleness_v1` moet `stale_planned=0`, `stale_active=0` en `stale_unstarted=0` geven. Anders is de closure stuk en opent de agent een herstelverplichting.
- Een kalenderregel die als voltooid telt, moet een gemeten uitkomst hebben; sluit nooit met `COMPLETE` zonder meetbewijs.

## Bij welk experiment hoort een bericht
Het experiment uit de publicatie zelf (`content_publication_obligations.experiment_id`) wint. Daarna telt de koppeling die er al is, en pas dan de datum. Een experiment dat een ander kanaal noemt, wordt nooit gekoppeld. Een LinkedIn-test telt zijn berichten via `social_learning_applications`, niet via `bg_post_kenmerken`. Kies nooit op `updated_at`: een sluiting of correctie verandert die datum.

## Preventie
Een nieuw experimenttype krijgt in dezelfde PR een sluitregel en een staleness-controle, met test.

## Tel eerst goed
Op 2 januari 2027 leken 171 van 246 experimenten nooit uitgevoerd. Ze waren al gesloten, niet open. 111 waren dubbele regels, 49 hadden gepubliceerd werk, 11 waren echt niet gedaan (10 kalenderdagen en 1 sitetest). Tel daarom unieke experimenten en zoek publicatiebewijs voordat je 'niet uitgevoerd' schrijft.

## Wat kan bij dit verkeer nog iets beslissen
Gemeten over 30 dagen tot 2 januari 2027, herhaal dit voor je een test kiest:
- Site: 154 sessies met zichtbaar menselijk gedrag, drukste pagina `/product` met 37. Om een stijging van 5% naar 10% aan te tonen zijn ongeveer 435 sessies per variant nodig: bijna twee jaar. Geen enkele sitetest kan nu beslissen.
- LinkedIn bedrijf: 7 van 24 posts op tijd gemeten, mediaan 5 vertoningen. Vier gemeten posts in zeven dagen wordt zelden gehaald; verwacht `onvoldoende_bewijs`.
- LinkedIn persoonlijk: 19 van 20 posts gemeten, mediaan 7 reacties. Dit is het enige kanaal met genoeg metingen voor een grove vergelijking, maar de laatste drie tests hadden 0 posts met bewezen variant. Eerst dat bewijs, dan pas een nieuwe test.
