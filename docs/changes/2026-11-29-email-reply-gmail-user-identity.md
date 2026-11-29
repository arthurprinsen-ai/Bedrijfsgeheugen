# Gmail reply ingest: stuur de connectie-eigenaar mee (29 november 2026)

- Waargenomen: `powerhouse-email-reply-loop` faalt sinds de herkoppeling van 21 november bij elke run (327 foutregels, `GMAIL_FETCH_FAILED_400`).
- Waarschijnlijke oorzaak: `user_id` ontbrak naast `connected_account_id`; de andere Gmail-aanroepers sturen beide.
- Wijziging: `supabase/functions/_shared/composio-gmail-request.mjs` bouwt de aanroep. Geen nieuwe scheduler, verzender of toestemming.
- Bewijs nodig voor live: een natuurlijke run met status `ok` in `bg_gezondheid`. Issues #6095, #6097 en #6098 blijven tot dan open.
- Let op: de lus kijkt 14 dagen terug; de laatste verzonden mail is van 21 november. Een `ok` met `eligible=0` bewijst geen Gmail-ophaling.
