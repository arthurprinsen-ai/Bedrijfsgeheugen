# 2026-12-16 media receipt records the actual model

The generation receipt accepted only `wan3-0` and always wrote `openart_model: wan3-0`. The Kling 3 Omni test candidate (claimed, 280 credits, history yBkKFCkKOMEw3xFIRMje) could not be pinned. The receipt now accepts `wan3-0` and `kling-3-omni` and records the model that was sent. Face gate, budget cap and one-claim rule are unchanged. Test: `tests/brain-mira-pin-actual-model-20261216.test.mjs`.
