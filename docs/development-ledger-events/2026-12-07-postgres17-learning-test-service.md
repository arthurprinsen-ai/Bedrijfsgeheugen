# Lokale PostgreSQL 17-service voor oorspronkelijke learningevaluaties

- Datum: 2026-12-07
- Status: CANDIDATE
- Eigenaar: bestaande protected BRAIN delivery / BG169
- Aanleiding: [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900), [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
- Classificatie: uitvoeromgeving van admission- en learningbeveiligingsgates; `security_sensitive=true` en oorspronkelijke compiler `CI_SECURITY_GATE` met verplichte `HISTORICAL_REPLAY`, `SHADOW` en `CANARY`.

## Oorzaak

De oorspronkelijke learningevaluaties draaien in afzonderlijke Required-, admission- en projectorjobs. Alleen de bestaande lease-replayjob beschikte over PostgreSQL 17. De main-gebaseerde reusable admissionworkflow gebruikt daarnaast haar vertrouwde main-configuratie wanneer zij een nieuwe kandidaat evalueert.

## Begrensde wijziging

Drie bestaande jobs krijgen een lokale `postgres:17`-testservice. Uitsluitend hun oorspronkelijke evaluatiestap ontvangt de specifieke lokale testdatabase-URL. De drie workflowdelta's en de learning, changebeschrijving en deze ledgerentry vormen samen zes gewijzigde bestanden.

De oorspronkelijke gates, compiler, modes, voorwaarden, permissions, shellscripts en lease-replay blijven gelijk. Deze voorwaarderelease introduceert geen featuretest die nog niet op main staat. Zij verandert geen productieauthenticatie of writerbevoegdheid. De latere securitygevoelige feature behoudt haar eigen volledige evaluatie- en productievereisten.

## Controle en vereiste ontvangst

Alle drie verplichte modi voeren dezelfde vier ongewijzigde bestaande regressies uit. Zij controleren canonicalization, protected admission, fail-closed dependency-installatie en exact skillprojectionbewijs en vereisen geen nieuwe PostgreSQL-adapter. De structurele workflowvergelijking begrenst de wijziging tot de service en de specifieke evaluatie-env.

De oorspronkelijke beschermde merge, native CI-servicehealth en exacte learning-/projectorontvangst moeten de release afsluiten. De werkelijke nieuwe PostgreSQL-adapter behoort tot de volgende featuregate. Deze configuratie levert geen productieaudit of downstream-bron-ACK.

- Learning: `brain/learning/2026-12-07-postgres17-learning-test-service.json`
- Wijziging: `docs/changes/2026-12-07-postgres17-learning-test-service.md`
