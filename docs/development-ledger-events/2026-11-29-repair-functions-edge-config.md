# Edge-configuratie voor vier herstel-functies (29 november 2026)

Na merge van #6089, #6090 en #6091 faalde Supabase Edge Production Authority met `SUPABASE_EDGE_FUNCTION_NOT_DECLARED_IN_CONFIG`. De vier functies staan nu in `supabase/config.toml` met `verify_jwt = false`; de autorisatie zit in de functie zelf. Regel: functiebron en configblok in dezelfde PR. Productiebewijs volgt uit de volgende run van de authority-workflow.
