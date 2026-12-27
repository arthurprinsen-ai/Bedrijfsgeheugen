# 2026-12-27 — Mails alleen voorbereiden met vastgelegde toestemming

- **Wat:** de voorbereiding van commerciële mail volgt de toestemmingsregel van de verzender.
- **Waarom:** 171 van 171 voorbereide mails werden daarop geweigerd.
- **Bewijs:** `tests/brain-email-preparation-requires-permission-20261227.test.mjs` en een replay; productiebewijs volgt bij de run van 28 december 06:24 UTC.
- **Terugdraaien:** beschermde revert plus een migratie met de vorige functieteksten.
