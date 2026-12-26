# Het oude portaal bevestigt alleen wat echt is aangekomen — 26 december 2026

Parent #4198. Fingerprint `portal|customer|signature-and-feedback-confirmed-without-receipt|20261226-v1`.

**Gemeten:** het oude portaal stuurde feedback, rapportaanvragen en in sommige gevallen een akkoord naar Make. Daar staat geen ontvanger meer aan. Ook bij een weigering meldde het scherm dat het bericht binnen was of dat er was getekend.

**Wat verandert:**
- Tekenen gaat alleen nog via de database (`offerte_akkoord`). Zonder inlog wordt er niet getekend en staat er waarom. Er is nog één tekenblok.
- Een akkoord dat alleen in de browser stond, telt niet meer als handtekening.
- Feedback en rapportaanvragen gaan naar de mail, langs dezelfde dienst als het contactformulier. "Binnen" verschijnt pas na bevestiging.
- Meerwerk is een aanvraag die wij bevestigen, geen handtekening. Het blok werkte niet door een scriptfout en werkt nu wel.
- Dezelfde scriptfout hield ook het welkomstblok, het werkoverzicht en de rollenkaart tegen. Die zijn weer zichtbaar.
- In de demo wordt niets verstuurd of getekend.

**Ongewijzigd:** de database, de rechten en de routes naar het nieuwe portaal.

**Open:** ontvangst van een echt bericht is nog niet bewezen. De interne koppelingenpagina gebruikt nog de oude route; die map valt buiten de geregistreerde leverpaden.

**Terugdraaien:** beschermde revert.
