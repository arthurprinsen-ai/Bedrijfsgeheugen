# LinkedIn-post met carrousel of afbeelding wordt voortaan gemeten

Parent #4198. Fingerprint `content|linkedin-personal|attachment-post-never-measured|20270102-v1`.

**Gemeten (2 januari 2027):** sinds 1 november kregen 34 persoonlijke tekstposts live bewijs. De eerste carrousel op het persoonlijke profiel (2 januari) bleef op `PUBLISHED`, zonder publicatietijd en zonder meting.

**Oorzaak:** LinkedIn weigert het teruglezen van persoonlijke posts via de API (403). Voor tekstposts leest de publisher daarom de openbare pagina. Bij een bijlage werd die stap overgeslagen, omdat tekst geen bijlage bewijst. Daardoor was er ook geen publicatietijd, en zonder tijd wordt een post niet geregistreerd en niet gemeten.

**Wat verandert:** de publisher leest de openbare pagina nu ook bij een post met bijlage. Kloppen auteur, volledige tekst, dag en post-ID, dan bewaart hij dat als apart bewijs met `attachment_verified: false`. De bestaande meting mag de post daarmee meenemen. Hooguit één leespoging per uur, en geen enkele meer zodra het bewijs er is.

**Ongewijzigd:** de post blijft `PUBLISHED`. De eisen voor `LIVE_PROVEN` en `provider_truth_verified` zijn gelijk gebleven. Geen nieuwe post, planner of migratie. Een meting zegt niets over effect of omzet.

**Aangepaste test:** de controle op de schrijfactie eiste letterlijk `LIVE_PROVEN`. Nu eist die de status en versie die net gelezen zijn.

**Open:** teruglezen in productie na de uitrol. De eerste meting kan pas 24 uur na publicatie, op 3 januari.
