# Persoonlijke LinkedIn-post: bronvoorraad droogt niet meer op — 23 december 2026

Parent #4198. Fingerprint `powerhouse|personal-source|reserve-locks-topic-starvation|20261223-v1`.

**Oorzaak (gemeten):** op 23 december waren er 21 ongebruikte bronnen, maar 0 selecteerbaar. De selector maakte per dag twee kandidaten en telde beide als gebruikt: het onderwerp ging 7 dagen op slot en de bron voorgoed, ook als er nooit een post van kwam. Met elf onderwerpen loopt dat binnen een week leeg. Daarna bleef de dag leeg, omdat de contentlus alleen bij een nieuw persoonlijk feit opnieuw keek; die controle las bovendien `updated_at` niet mee en kon dus nooit slagen.

**Wat verandert:**
1. Alleen een bron met een echte tekst, of een afgewezen bron, telt als gebruikt.
2. Onderwerpen met 7 dagen rust gaan voor, dan 3 dagen, dan 2. Nooit twee dagen achter elkaar.
3. Drie kandidaten per dag; is alles afgewezen, dan komen er nieuwe bij.
4. `projectmarge` en `late-facturering` (bestaande radaronderwerpen) doen mee.
5. Een dag zonder bron wordt elk uur opnieuw geprobeerd, zolang er niets verstuurd is.
6. `bg_gezondheid` / `powerhouse-personal-source-supply` waarschuwt voordat de voorraad op is.

**Ongewijzigd:** bronklasse, 14 dagen geen herhaling van bronsite, eindredactie, dubbelcontrole, één verzending per dag.

**Bewijs vooraf:** simulatie op productiedata in Postgres 16. Oude logica: 4 posts in 14 dagen. Nieuwe logica: 19 dagen op rij gevuld zonder één nieuwe bron, 0 dubbele bronnen.

**Open:** migratie-lockregel volgt na productie-readback. Regressie: `tests/brain-personal-source-supply-never-dry-20261223.test.mjs`. Terugdraaien via beschermde revert.
