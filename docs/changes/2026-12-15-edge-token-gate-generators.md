# 2026-12-15 — token-poort voor bedrijfsnieuws en native content

Fingerprint: `powerhouse|security|public-paid-edge-functions-token-gate|20261215-v1`.

**Bevinding.** `bg-bedrijfsnieuws` en `bg-native-content-generate` stonden publiek aan (verify_jwt uit) zonder controle op de aanroeper, terwijl ze OpenAI, Tavily en Notion aanroepen. Wie de URL kende kon betaald werk starten. Twee cron-jobs belden ze zonder token. Beide functies stonden bovendien niet in `supabase/config.toml`.

**Wijziging.** Beide functies controleren `x-powerhouse-token` tegen het vault-geheim vóór elk providerwerk (zelfde patroon als `bg-externe-signalen`). Een migratie zet `bg-inhaakpost-genereren` en `bg-bedrijfsnieuws-werkdagen` om naar `public.bg_roep_functie`, dat het token meestuurt; roosters blijven gelijk. Beide functies staan nu in config.toml met de bestaande `verify_jwt=false`.

**Volgorde en risico.** Functie en migratie komen in dezelfde levering; de jobs draaien pas om 06:10 en 06:31 UTC, dus er is geen venster met afgewezen aanroepen. De lock-regel voor de migratie volgt in een aparte PR na readback.

**Open.** `bg-inhaakpost-genereren` en `bg-native-content-generate-daily` roepen dezelfde functie aan (dubbel); bewust niet samengevoegd in deze PR.
