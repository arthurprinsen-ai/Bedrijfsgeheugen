# Model catalogue checked at suppliers, daily audit follows the October decision

## What changed in the catalogue

- 96 of 110 records have new receipts from official supplier pages. 75 were checked with a page retrieved in the last 14 days. No `verified_at` date was moved, because every check is partial.
- Newly deprecated: gpt-image-2, gpt-live-1, Codestral (retires 31 December 2026), Mistral Large 3, Mistral Medium 3.5, Voxtral TTS, Voxtral Mini Transcribe 2 and Realtime.
- Newly retired: claude-sonnet-4-5 (30 November 2026) and GLM 5.2 on Mistral (31 October 2026).
- DeepSeek prices are peak rates; the lower off-peak rates are now recorded.

## What changed in the daily audit

- Red when a recommendable model is stale on either date, or when a source, date, supplier check, limitation or governance field is missing.
- Stale records that cannot be recommended give `RESEARCH_ONLY_STALE`: a visible warning with the full list, no failure.
- Why: a product decision of 15 October 2026 allows this, and a test requires some records to keep their 30 September date. The old rule contradicted both and could not pass honestly.

## Still open

- 35 records have no supplier check within 14 days: all 21 Google models, seven Falcon models, three xAI models, two Amazon models, Llama 4 Scout and Qwen3 32B. The Google pages were only available as copies of 2 November; the price page could not be read.
- Prices of older OpenAI models and of deprecated Mistral models are no longer on the price pages and are marked not verified.
- Capabilities, deployment and governance were not re-checked.
- No model qualifies for automatic recommendation, so the public advisor gives none.
- New models such as gpt-6.3-astra, Claude Opus 5.6, Gemini 4 Argon and Mistral Large 4 are not in the catalogue yet.
