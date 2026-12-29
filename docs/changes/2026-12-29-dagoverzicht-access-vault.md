# Toegangscode dagoverzicht in Vault

De controle op de toegangscode van het dagoverzicht staat nu op één plek in de database, met de gegevens in Vault. Het dagoverzicht, het meetoverzicht, de salescyclus en de experimentacties gebruiken dezelfde controle. Ontbreekt het gegeven of is de database onbereikbaar, dan is er geen toegang.

De huidige code blijft werken. Wisselen kan zonder nieuwe release: `select public.bg_dagoverzicht_nieuwe_code();` in de SQL-editor van Supabase maakt een sterke code, bewaart alleen de hash en toont de code één keer. De vorige code vervalt direct.
