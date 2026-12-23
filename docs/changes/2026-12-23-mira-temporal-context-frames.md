# Mira-reel: meer bewijs voor de temporele controle

**Wat:** de frame-extractor levert naast start, midden en eind vier extra, verkleinde contextframes. Alleen de temporele verifier gebruikt ze (maximaal 6 extra, chronologisch gesorteerd).

**Waarom:** met drie losse frames kon de controle niet bewijzen dat een video één ononderbroken opname is (23 december: pass=false, zekerheid 0,78).

**Ongewijzigd:** gezichtsgrens 0,90 op start/midden/eind, alle passvoorwaarden en de zekerheidsgrens 0,9 van de temporele controle, budget en limiet van een generatie per dag.

**Niet opgelost:** de gezichtsafwijking op het eindframe (0,87 op 23 december). Daarvoor is de prompt van de geplande taak aangescherpt.

**Open:** live bewijs na uitrol van Netlify en de Supabase-functies en de eerste natuurlijke run.
