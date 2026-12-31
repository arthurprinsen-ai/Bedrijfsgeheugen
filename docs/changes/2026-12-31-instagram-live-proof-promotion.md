# Instagram-post krijgt live-bewijs na een tweede controle bij Meta

Parent #4198, publicatie-eigenaar #4439. Fingerprint `content|instagram|published-post-never-live-proven|20261231-v1`.

**Gemeten (31 december 2026):** de posts van 28, 29 en 30 december staan bij Meta, met ID en permalink. Ze bleven op `PUBLISHED` staan. De 24 opgeslagen metingen werden daardoor niet gekoppeld.

**Oorzaak:** de publisher schreef altijd `PUBLISHED`, zonder permalink. De meetoverdracht neemt alleen `LIVE_PROVEN` aan. Geen enkele stap zette die status.

**Wat verandert:** de bestaande uurcontrole van de publisher leest de post nog een keer bij Meta. Kloppen ID, account, dag en permalink, dan wordt de verplichting `LIVE_PROVEN`. Maximaal twee posts per keer, tot 14 dagen terug.

**Ongewijzigd:** geen nieuwe post, geen nieuwe planner, geen drempel aangepast. Live-bewijs zegt niets over bereik, effect of leren. Posts die zijn afgekeurd of overgeslagen blijven zo.

**Open:** teruglezen in productie na de uitrol, en daarna de koppeling van de metingen.
