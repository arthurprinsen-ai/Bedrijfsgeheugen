# Herstel: niet-meetbare overdracht blijft open — 26 december 2026

Parent #4198. Fingerprint `powerhouse|runtime-health|not-measurable-handoff-violated-terminal-guard|20261226-v1`. Herstelt een fout uit #6646.

**Gemeten:** de overdrachtscontrole schreef na 15:44 UTC niets meer. Elke run stopte met `CONTENT_HANDOFF_TERMINAL_VETO_PROOF_REQUIRED`. De fout verdween daardoor na twee uur uit de teller, zonder herstel.

**Oorzaak:** een geplaatste post zonder meetbaar venster werd geannuleerd. De bestaande poort staat dat alleen toe bij een bewezen publicatieveto.

**Wat verandert:** die overdracht blijft open, met stap `NOT_MEASURABLE_ACK` en zonder vervaldatum. Een mislukte controle schrijft voortaan zelf een fout, onder hetzelfde uurbewijs.

**Ongewijzigd:** de poort, de planning en de rechten.
