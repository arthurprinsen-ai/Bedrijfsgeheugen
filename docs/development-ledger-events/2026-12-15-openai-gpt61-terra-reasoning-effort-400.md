# 2026-12-15 — RECOVERY — gpt-6.1-terra weigt reasoning effort minimal (HTTP 400)

- **Fingerprint:** `powerhouse|ai-provider|openai-gpt-6-1-terra-reasoning-effort-400|20261215-v1`
- **Signal:** Heartbeat `powerhouse-forecast-calibrator` gaf om 2026-12-15 09:22 UTC `AI_PROVIDER_REQUEST_FAILED:400`, nadat de registry naar gpt-6.1-terra was gegaan (daarvoor 404).
- **Impact:** forecastkalibratie en predictive-engine blijven falen ondanks de modelwissel.
- **Root cause:** `powerhouse-predictive-engine/openai-forecast.mjs` stuurde `reasoning.effort: minimal`; dat staat niet bij gpt-6.1-terra. PR #6435 paste alleen de Mira-vision-aanroep aan.
- **Final fix:** effort `low` in `openai-forecast.mjs`; regressietest dekt nu beide aanroepplekken.
- **Owner:** originele ONE BRAIN provider-governance eigenaar.
- **Regression gate:** `tests/brain-openai-gpt5-mini-shutdown-successor-20261215.test.mjs`.
- **Verification boundary:** repository candidate. Een groene natuurlijke run van forecast-calibrator en predictive-engine ontbreekt nog; EVIDENCE_DUE.
- **Rollback/last-known-good:** revert zet effort terug op minimal (dan 400 op gpt-6.1-terra).
