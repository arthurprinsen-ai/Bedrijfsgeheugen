# Cross-browser assurance: herkansing bij transportfouten (29 november 2026)

- Waargenomen: 27 t/m 29 november telkens 168 aaneengesloten desktoproutes met `ERR_SSL_PROTOCOL_ERROR`.
- Wijziging: na elke viewportronde een seriele herkansing na 60 seconden (`tools/site-shell/transport-replay.mjs`).
- Niet opgelost: de overige fouten (onder meer CLS boven 0,1). De workflow wordt hierdoor niet vanzelf groen.
- Niet bewezen: de oorzaak van de weigering en het effect in een echte run.
