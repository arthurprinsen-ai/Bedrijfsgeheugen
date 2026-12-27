# Mira: prompt follows the start frame, continuity measured on every frame

No Instagram post since 7 October. Two independent causes, both measured on 27 December.

1. **The prompt contradicted the start frame.** The start frame shows Mira at an angle, looking down, with a mug. The prompts asked for a frontal close-up without a mug. The verifier called the result the same person, but scored a frontal face 0.81 to 0.88. In the start-frame angle she scored 0.97 to 0.99 (18 December). A mug in front of her face scored 0.30 to 0.45. "Tripod" put a tripod in the picture and "9:16" burned digits into it.
2. **The continuity judge saw 7 of 192 frames.** Replayed on the rejected takes of 23 and 26 December it marked every item correct but gave 0.83 and 0.84, because sparse frames cannot exclude hidden cuts. The bar is 0.90, so a good take could fail as well.

Change:
- The router returns `producer_prompt` in `generation_preflight` and refuses a supplied prompt that contradicts the start frame, before credits are spent.
- The frame extractor compares every consecutive frame pair of the original MP4. The temporal judge gets that measurement, including what it cannot detect. A measured cut always rejects.

Calibration: eight real takes 0.004 to 0.042; five splices between visibly different shots 0.25 to 0.57; limit 0.10. A slow fade (0.029) and a splice between near-identical frames (0.022) are not detected and stay with the judge.

Not changed: face threshold 0.90, same person, confidence bar 0.90, two generations and 500 credits per day, Meta ID read-back. Rejected takes stay rejected.

Terminal proof required: a new take that passes both proofs and an Instagram ID read back.
