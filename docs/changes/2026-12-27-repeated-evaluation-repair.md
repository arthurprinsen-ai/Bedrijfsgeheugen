# Evaluaties die elke run opnieuw mislukten — 27 december 2026

Parent #4198. Fingerprint `powerhouse|runtime|same-evaluation-fails-every-run|20261227-v1`.

**Gemeten in productie:** de dagelijkse contentreconciliatie liep in 30 dagen 1.918 keer vast, vandaag 64 keer op de LinkedIn-bedrijfspost. De lusbewaking schreef 12.531 foutregels, 1.008 in de laatste week, terwijl het oordeel zelden wijzigde.

**Oorzaken en herstel:**
1. **Bedrijfspagina wisselend zichtbaar.** De tool geeft één organisatie per pagina terug en er zijn twee beheerde pagina's. De code las alleen de eerste. Nu bladert zij door, met een vast maximum. Een ontbrekende rol blijft onbewezen.
2. **Bewijs overschreven.** Een mislukte latere controle zette bewijs van een live post op onwaar. Daarna weigerde de bestaande bewaking de rij en stopte de hele reconciliatie. Het bewijs blijft nu staan en de laatste controle staat er apart naast, ook als die mislukt. Een geweigerd kanaal stopt de andere kanalen niet meer.
3. **Verdwenen post.** De persoonlijke post van 21 december bestaat volgens LinkedIn niet meer (404). De collector slikte die melding in. Nu telt dit apart, zonder meetwaarde en alleen als dezelfde toegang voor een andere post wel werkt.
4. **Oude Instagram-posts.** Vier posts uit september hebben geen sluitende koppeling met hun oude registratie. Ze blijven zichtbaar als niet gekoppeld. Een botsing jonger dan 30 dagen blijft een fout.
5. **Nog niet verwachte data.** De dagelijkse bronregels stonden altijd op fout door data die later mag komen. Het aantal gaten en het label PARTIAL blijven; alleen een bron voorbij zijn termijn is een fout. GA4 volgt de bestaande toestemmingsregel.
6. **Herhaalde foutregel.** Een ongewijzigd oordeel ververst zijn eigen regel. Een wijziging krijgt een nieuwe regel.

**Ongewijzigd:** alle bewakingen, drempels en planningen. Er zijn geen bestaande rijen aangepast of verwijderd en er wordt niets gepubliceerd.

**Bewijs vooraf:** PostgreSQL 16 met de productiefuncties: zonder herstel dezelfde fout, met herstel niet. Een post zonder bewijs wordt nog steeds geweigerd. De nieuwe bronregel meldt op productiedata nog steeds de echte gaten van 20 tot en met 24 december.

**Open:** verlopen voorspellingen (PR #6708), de afgekeurde Instagram-video's en de eerste betalende klant.

**Terugdraaien:** beschermde revert plus een migratie met de vorige functieteksten.
