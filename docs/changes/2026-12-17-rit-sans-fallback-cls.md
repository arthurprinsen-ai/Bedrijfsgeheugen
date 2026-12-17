# Verspringen op blogpagina's: reserveletter met gelijke maten

**Wat:** `--rit-sans` noemt nu `Instrument Sans Fallback` (en de Roboto-variant) vóór `system-ui`. De stijlbladversie is opgehoogd.

**Waarom:** zolang het webfont niet binnen was, viel de tekst terug op een bredere systeemletter. De auteursregel liep over op twee regels en bij de wissel schoof de pagina 24 px (tablet CLS 0,11 tot 0,25). Lokaal nagebootst met vertraagde fonts; na de aanpassing maximaal 0,001.

**Open:** in de controle op de lokale kandidaat laden de eigen fontbestanden niet (ze wijzen naar productie en worden afgebroken). De drempel en de controle zijn niet aangepast.
