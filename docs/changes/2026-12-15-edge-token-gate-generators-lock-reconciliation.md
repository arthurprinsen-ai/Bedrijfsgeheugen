# 2026-12-15 — lock-regel voor de token-poort op de generators

Fingerprint: `powerhouse|security|public-paid-edge-functions-token-gate|20261215-v1`.

**Wat dit is.** Vervolg op PR #6449 (squash `1878c43e`). De lock-regel mocht niet in dezelfde PR als de migratie.

**Readback vooraf.** `schema_migrations` bevat `20261215150000`. De jobs `bg-inhaakpost-genereren` en `bg-bedrijfsnieuws-werkdagen` roepen nu `public.bg_roep_functie` aan (roosters ongewijzigd). Een POST zonder token op `bg-bedrijfsnieuws` en `bg-native-content-generate` geeft HTTP 401 `UNAUTHORIZED`.

**Wijziging.** Lock-regel toegevoegd, test eist hem, learning-record markeert `production_readback_verified`. Geen runtimecode.

**Nog niet bewezen.** Een groene natuurlijke run met token om 06:10 en 06:31 UTC op 2026-12-16.
