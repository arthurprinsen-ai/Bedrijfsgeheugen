# Mira: one second generation per day after a rejected first video

On 24, 25 and 26 December the first Mira video failed the independent face proof on the middle frame. The router only allowed a claim for a job that had never been generated, so the day was lost.

Change: a separate exact-job claim `powerhouse_claim_instagram_media_job_retry_v1` and a router branch. It applies only when the first video of the same frozen winner was rejected (face, continuity or dimensions), the job is still unpublished and unvetoed, and the first quote plus the new quote stay within 500 credits. The pin step accepts attempt 2 only with the retry marker. Nothing else is relaxed: face threshold 0.90, same person, three frames, temporal proof, Meta ID read-back.

Not changed: no Make or Buffer, no extra scheduler or publisher, no third attempt.
Terminal proof required: a real second generation, both proofs at 0.90 or higher, and an Instagram ID read back.
