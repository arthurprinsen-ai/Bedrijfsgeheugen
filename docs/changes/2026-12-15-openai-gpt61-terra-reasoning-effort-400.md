# 2026-12-15 — voorspellingsaanroep gebruikt een reasoning effort die gpt-6.1-terra niet kent

Fingerprint: `powerhouse|ai-provider|openai-gpt-6-1-terra-reasoning-effort-400|20261215-v1`.

**Wat er stuk was.** Na de modelwissel (PR #6435) gaf `powerhouse-forecast-calibrator` geen 404 meer maar een 400. Het model werkt dus, maar het verzoek bevat een parameter die het nieuwe model afwijst.

**Oorzaak.** `powerhouse-predictive-engine/openai-forecast.mjs` stuurt `reasoning.effort: minimal`. Dat is voor gpt-6.1-terra niet vermeld. In PR #6435 pasten we alleen de Mira-vision-aanroep aan.

**Herstel.** Effort `low` in die aanroep; de regressietest controleert nu beide aanroepplekken.

**Nog niet bewezen.** Een groene natuurlijke run van forecast-calibrator en predictive-engine na deze release. Het incident blijft OPEN tot dat in `bg_gezondheid` staat.
