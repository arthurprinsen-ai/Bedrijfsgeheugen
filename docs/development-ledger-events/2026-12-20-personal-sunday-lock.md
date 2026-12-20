# Sunday external source production readback

- Fingerprint: `powerhouse|publication-recovery|linkedin_personal|sunday-migration-lock|20261220-v1`
- Source: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6566 under #4198, production commit eb7d8123ee4e8ef60d30937a201580fcf777a872.
- The 931 existing version and name pairs match production. The only additional applied migration is 20261220101500 personal_sunday_external. The production selector matches preview. Orchestrator version 1245 and publisher version 1449 include the Sunday source class.
- Append one identity after readback. Do not replay the SQL. Regression: `tests/brain-personal-external-source-class-20261216.test.mjs`.
- Keep the existing daily source planning pass before scoped generation. Scoped generation alone returned NO_PENDING_ARTIFACT. A deployment never counts as delivery. Check the original personal provider receipt, company receipt and subsequent observations independently.
