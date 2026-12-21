# Productieregistratie bg-dagoverzicht

Herstel van #6576 binnen #4661. [De oorspronkelijke controle](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/50736719967/job/156562517119) stopte op SUPABASE_EDGE_FUNCTION_NOT_DECLARED_IN_CONFIG. Supabase v12 is actief met verify_jwt=false. De bron op main weigert een ongeldige x-bg-token met 401 vóór createClient en laat interne foutdetails weg. Behoud de bestaande beveiliging en registreer alleen deze functie.

Voer node --test tests/brain-bg-dagoverzicht-provider-config.test.mjs uit. Twee fouten op de uitgangsversie, drie geslaagde controles na registratie. Controleer na BG169 via de bestaande Supabase-route de exacte index.ts, versie en authenticatiemodus. Bij afwijking de functie niet als live markeren. Draai uitsluitend via beschermd herstel terug en controleer de provider opnieuw. Geen andere functies of autorisaties wijzigen.
