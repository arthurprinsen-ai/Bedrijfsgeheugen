# Mira: end frame variant to anchor identity

Five days of Mira videos failed the face proof in the middle or at the end. Research (Veo 3.1 first/last frame guidance) says an end frame anchors the clip; a byte-identical end frame was rejected on 20 December as a looped still.

Change: `MIRA_END_FRAME_URL`, a 90% centre crop of the master (`assets/mira-master-9x16-v1-end.jpg`), is accepted as optional end frame in the pre-spend check. Start-only and start-equals-end remain accepted.

Not changed: face threshold 0.90, same-person match, three-frame proof, temporal proof, budget caps, Meta ID read-back.
Terminal proof required: a generation with this end frame, both proofs at 0.90 or higher, and an Instagram ID read back. Whether the temporal verifier accepts the slight push-in is unproven.
