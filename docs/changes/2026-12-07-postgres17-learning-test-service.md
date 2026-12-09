# PostgreSQL 17 voor de bestaande learningevaluaties

Deze afzonderlijke voorwaarderelease onder [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198) geeft drie bestaande evaluatiejobs een eigen lokale PostgreSQL 17-testservice. De oorspronkelijke beschermde deliveryketen blijft de eigenaar van toelating, promotie en bewijs.

## Oorzaak en volgorde

Required preflight, protected admission en skillprojection voeren de oorspronkelijke learningcompiler uit op afzonderlijke runners. De PostgreSQL-service van de bestaande lease-replayjob is alleen beschikbaar op de runner van die job. Een learning die echte SQL-evaluaties verplicht stelt, heeft daarom ook op de andere evaluatierunners een lokale testdatabase nodig.

De oorspronkelijke Unified-deliveryworkflow op main roept bovendien de reusable hygiene-workflow uit dezelfde vertrouwde workflowrevisie aan. Die job kan de kandidaat uitchecken, maar gebruikt nog steeds de jobconfiguratie van main. Daarom moet deze testconfiguratie eerst via de oorspronkelijke beschermde keten landen. Daarna kan de afzonderlijke technische-auditreparatie haar nieuwe SQL-regressie verplicht stellen.

## Wijziging

| Bestaande workflow | Bestaande job | Enige stap met de specifieke test-URL |
| --- | --- | --- |
| `required-test.yml` | `preflight` | `Evaluate changed Brain learning before protected merge` |
| `powerhouse-delivery-hygiene.yml` | `admission` | `Require canonical learning evidence at protected admission` |
| `powerhouse-skill-projection.yml` | `skill-projection-contract` | `Evaluate changed learning before canonicalization` |

Elke job krijgt `postgres:17`, een uitsluitend lokale testdatabase, de bestaande `pg_isready`-healthcheckvorm en een lokale poortmapping. Alleen de genoemde evaluatiestap ontvangt `ORIGINAL_TECHNICAL_AUDIT_TEST_DATABASE_URL`. Het vaste wachtwoord behoort uitsluitend bij deze tijdelijke testservice.

De bestaande compiler, jobvoorwaarden, workflowtriggers, permissions, checkoutidentiteit, dependency-installatie, testcommando's en evidencegates blijven exact gelijk. De bestaande lease-replayjob behoudt haar oorspronkelijke service en tests. Deze release bevat geen verwijzing naar de nieuwe technische-audit-SQL-test; die komt met de afzonderlijke featurewijziging.

## Classificatie en verificatie

Deze learning betreft de uitvoeromgeving van oorspronkelijke admission- en learningbeveiligingsgates. Zij gebruikt daarom `security_sensitive=true`: de oorspronkelijke compiler verlangt `CI_SECURITY_GATE` met `HISTORICAL_REPLAY`, `SHADOW` en `CANARY`. Alle drie modi voeren dezelfde bestaande regressies uit, die geen nieuwe PostgreSQL-adapter nodig hebben. De drie configuratiewijzigingen en drie metadata- en documentatiebestanden veranderen geen productieautorisatie, authenticatiecode, secrets, tokenrechten of writerbevoegdheid. De afzonderlijke auditfeature moet later haar eigen echte SQL-regressie in alle verplichte modi bewijzen.

De evaluatie gebruikt vier al bestaande regressiebestanden. Die controleren de compilerprioriteiten, verplichte protected admission, de werkelijke dependency-installatiestap en exact bewijs voor skillprojection. De bestaande security-cases moeten hun oorspronkelijke shadow/canary-eisen blijven bewijzen. De originele testbestanden en hun dependencies worden niet gewijzigd.

Een aanvullende structurele vergelijking van elke workflow staat uitsluitend de nieuwe joblokale service en de specifieke evaluatie-env toe. Daardoor blijven alle overige workflowvelden, bestaande shellscripts en authorityvoorwaarden aantoonbaar gelijk. De daadwerkelijke start en healthcheck van `postgres:17` worden door de oorspronkelijke native CI geleverd.

```sh
node --test tests/brain-learning-canonicalization-gate-v1.test.mjs \
  tests/brain-required-admission-learning-gate-v1.test.mjs \
  tests/brain-admission-learning-dependency-bootstrap-20261130.test.mjs \
  tests/brain-skill-projection-exact-replay-20261127.test.mjs
```

De volgende technische-auditwijziging moet haar echte PostgreSQL-adapter en alle verplichte securityevaluaties zelfstandig bewijzen. Lokale evaluatiegeschiktheid van deze configuratie is geen productieaudit, bronontvangst of downstream-ACK.

Machineleesbare preventieregel: `brain/learning/2026-12-07-postgres17-learning-test-service.json`.
