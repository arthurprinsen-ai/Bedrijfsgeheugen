# Composer: stop re-evaluating the same failing actions

Sales / engineering. Measured 22 to 28 December 2026: the composer evaluated the same 11 actions 43 to 115 times a day. 0 passed from 22 to 27 December. Each evaluation is a paid model call.

The new helper `supabase/functions/_shared/composer-failure-cooldown.mjs` finds actions with 3 or more failed evaluations in 24 hours. The composer skips them and asks the candidate function for extra rows, so they no longer take slots from other actions.

Not changed: the quality gate, anchor check, recipient authority, suppression, sending. Explicit `action_ids` still force an evaluation. If the quality table cannot be read, nothing is skipped.

Open: one action fails because its anchor is not in the source text. That is a correct rejection and is left to the source owner.

Review 2027-01-11: evaluations per day against the baseline of about 110, and passed evaluations must not fall.
