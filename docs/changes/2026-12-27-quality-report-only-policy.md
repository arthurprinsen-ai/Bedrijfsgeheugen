# Testmeldingen van het scriptbeleid zijn geen fouten — 27 december 2026

Parent #4198. Fingerprint `powerhouse|quality|report-only-policy-counted-as-failure|20261227-v1`. Besluit: Arthur, 27 december 2026.

**Gemeten:** de dagelijkse kwaliteitscontrole (52094554735) telde 1.162 consolefouten. Alle 1.162 kwamen van een scriptbeleid dat alleen meldt en niets blokkeert. Een beveiligingstest eist die header. Daardoor kon de controle nooit slagen en vielen echte contrastfouten niet op.

**Wat verandert:** precies deze drie soorten meldingen tellen niet meer als fout. Het aantal staat voortaan als `report_only_policy_messages` in het rapport.

**Ongewijzigd:** de header zelf, en alle andere consolefouten. Een overtreding van het beleid dat wél blokkeert, blijft een fout.

**Terugdraaien:** revert van deze PR.
