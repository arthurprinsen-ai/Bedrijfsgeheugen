# 2026-12-15 — bedrijfspost leest alleen ondernemersonderwerpen uit het probleemregister

Fingerprint: `powerhouse|content|company-ledger-consumer-topics-refused|20261215-v1`.

**Wat de data liet zien.** Na #6461 gaf de run van 19:50 UTC nog steeds een notitie dat er geen ondernemersprobleem met bronanker is. Het register heeft 99 bruikbare signalen, maar de best scorende onderwerpen zijn consumentenfrictie (pakketten, parkeren, wachtwoorden).

**Oorzaak.** Het model kreeg een consumentenonderwerp als anker en weigert dat terecht. De nieuwheidscheck vergeleek bovendien een slug met lopende tekst en herkende gebruikte onderwerpen nooit.

**Wijziging.** Voor `linkedin_company` leest de orchestrator alleen ondernemersonderwerpen (debiteuren, kennisoverdracht, capaciteitsplanning, klantverlies en verwante). De nieuwheidscheck vergelijkt de leesbare zin en lange woorden. Redactiepoort ongewijzigd.

**Open.** Een groene natuurlijke run is nog niet bewezen.
