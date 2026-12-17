# 2026-12-17 — Tablet CLS op blogpagina's

- Signaal: `website / browser` rood op PR #6521 en #6523, telkens andere blogroutes.
- Oorzaak: fontstapel in een CSS-variabele zonder maatgelijke terugval.
- Herstel: terugval vóór `system-ui`, nieuwe cacheversie, regressietest.
- Fingerprint: `powerhouse|growth|rit-sans-fallback-cls|20261217-v1`.
