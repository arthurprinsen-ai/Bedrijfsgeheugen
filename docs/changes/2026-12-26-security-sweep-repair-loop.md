# Dagelijkse beveiligingscontrole met direct herstel — 26 december 2026

Parent #4198. Fingerprint `powerhouse|security|daily-sweep-repair-loop|20261226-v1`. Eigenaar: de bestaande `agent-security`. Opdracht van Arthur, 26 december 2026.

**Gemeten:**
- De Security Guardian controleerde alleen websites. Bewijs over Supabase, GitHub en Netlify kwam uit losse sessies en was sinds begin november verlopen.
- Geen enkele agent las de open codemeldingen van GitHub.
- De nachtelijke pakketscan zag geen npm-pakketten, omdat de repo geen lockfile heeft. Groen betekende daar dus niets.
- `security` ontbrak in de teamgezondheid.
- De Guardian stond dagelijks op rood door acht lege sites die als actieve site waren ingedeeld. Eén nieuwe site werd niet bewaakt.

**Wat verandert:**
1. De bestaande scheduler (#171) start elke dag één controle van de database. Een gemiste beurt wordt dezelfde dag ingehaald.
2. Omkeerbare databasepunten worden direct hersteld, hoogstens 25 per keer, met de terugdraai-opdracht erbij. Rijbeveiliging gaat nooit meer uit; wie toegang nodig heeft, voegt een policy toe. Daarna volgt een nieuwe controle.
3. De bestaande workflow leest vier keer per dag de open codemeldingen en controleert de echte pakketlijst. Alleen aantallen gaan, ondertekend, naar de private opslag.
4. Elk punt krijgt één incident in het Brain. Blijft het een dag later weg, dan wordt het herstel `PROVEN`. Komt het op drie dagen in een maand terug, dan kleurt de herstelstap oranje.
5. `security` staat in de teamgezondheid en draagt codewerk over aan `engineering`.
6. Een uploadroute van het uitgefaseerde Make is gesloten.

**Bewust niet automatisch:** wijzigingen in code, opslagbeleid van de provider, sleutels en inloggen. Die gaan via een beschermde PR.

**Uitzondering toestaan:** zet `SECURITY_REVIEWED_PUBLIC` met de reden in de omschrijving van het databaseobject.

**Open:** de achterstand aan codemeldingen, en ontbrekende browserheaders op drie kleinere sites.

**Terugdraaien:** beschermde revert, plus `undo_sql` uit `powerhouse_security_guard_events`.
