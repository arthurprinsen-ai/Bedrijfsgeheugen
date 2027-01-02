# Welke berichten brengen bezoekers naar de site

Parent #4198. Fingerprint `marketing|social-site-visits|link-check-counted-as-visitor|20270102-v1`.

**Gemeten (2 januari 2027, laatste 30 dagen):** geen enkel bericht bracht aantoonbaar een bezoeker. 23 gemeten bedrijfsposts kregen samen 131 vertoningen (mediaan 5) en 1 klik. Persoonlijke posts kregen 131 reacties op 19 gemeten posts, maar hebben geen meetbare link.

**Fout in de meting:** elke bedrijfspost leek één bezoeker te brengen. Alle 36 sessies met een gedateerde postlink sinds 24 november waren automatische linkcontroles: één pagina, desktop, niet gescrold, hooguit 11 seconden. Wie de controle uitvoert, is niet vastgesteld.

**Wat verandert:** de nieuwe leesview `powerhouse_social_site_visits_v1` scheidt deze controles van mogelijke bezoekers. `not_ruled_out` is een bovengrens, geen bewijs van een mens. Er verandert niets aan data, publicatie of planning.

**Grens:** pas vanaf 30 mogelijke bezoeken per groep volgt een vergelijking.

**Open:** migratie toepassen en teruglezen; daarna de lock-regel in een eigen PR. `powerhouse_human_sessions_daily_v1` telt de controles nog mee.
