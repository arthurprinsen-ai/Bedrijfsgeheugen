# Persoonlijke bronklasse: externe bron of frictie — 16 december 2026

## Wat
Een aparte evidence-klasse `verified_external_source` voor persoonlijke LinkedIn-posts, plus een producer binnen de bestaande v2-RPC `powerhouse_materialize_source_backed_channel_candidates_v2` die de beste verse ondernemersfrictie uit de Probleemradar als kandidaat klaarzet (niet op zondag, elke bron één keer, vorm roteert en herhaalt niet twee keer achter elkaar).

## Waarom
Arthur besloot op 16 dec 2026 dat persoonlijke posts ook over fricties en externe bronnen mogen gaan, met zijn eigen stelling. De poort eiste altijd user-fact-lineage, waardoor 14–16 dec op `PERSONAL_SOURCE_PROOF_REQUIRED` stonden.

## Waarheidsgrens
De klasse bewijst alleen het externe feit. Beweringen over Arthurs eigen ervaring, klanten of team blijven verboden (`PERSONAL_EXTERNAL_SOURCE_LIVED_EXPERIENCE_CLAIM_FORBIDDEN`). De klassen `is_verified_user_founder` en `is_verified_founder_perspective` en de user-fact-regexes zijn niet aangeraakt. Reviewer en publisher gebruiken dezelfde gedeelde poort.

## Open
Migratie-lockregel komt in een aparte reconciliation-PR na readback in productie. Obligation 17 dec verwacht nog "droomreis hoofdstuk". Handmatige posts staan niet in `content_publication_obligations`.
