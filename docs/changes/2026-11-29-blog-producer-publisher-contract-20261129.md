# Blogketen: producent en publisher hetzelfde contract (29 november 2026)

**Waargenomen:** `Approved central blog publisher` rood op 23 t/m 28 november (laatste melding: "Focus-zoekwoord ontbreekt in titel"). `Native approved blog supply` rood op o.a. 28 en 29 november (`OPENAI_BLOG_TITLE_INVALID` op 29 november).

**Oorzaak:** de producent keurde artikelen goed die de publisher weigert, en een afgekeurde regel stopte de hele selectie.

**Herstel:** zelfcorrigerende generatielus (afkeurcode terug naar het model, maximaal drie aanroepen) en een selector die afgekeurde regels overslaat zonder ze te publiceren. Geen nieuwe scheduler, writer of publisher.

**Niet bewezen:** een natuurlijke run na merge. Al afgekeurde regels blijven Pending in Notion.
