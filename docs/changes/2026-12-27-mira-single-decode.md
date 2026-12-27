# Mira: read the video once instead of eight times

The frame step opened the MP4 separately for each of the seven frames, and since #6714 once more for the every-frame measurement. One of seven production calls on 27 December ended in a platform time-out (504).

Change: one decode now yields the measurement, the three face-gated frames and the four context frames. Checked with the production ffmpeg (7.0.2) on three real clips: all 21 images are byte-identical to the old ones, and the work takes 0.9 to 1.5 seconds instead of roughly 5 to 10.

## What the replays of #6714 showed

| Clip | Judge without measurement | With measurement |
| --- | --- | --- |
| 7 October, approved and published | 0.88, rejected | 0.91, passes |
| 26 December | 0.84 | 0.84 to 0.88 |
| 23 December | 0.83 | 0.84 |
| 18 December, almost still | rejected as animated still | rejected as animated still |

These are single runs; the score varies by a few hundredths. Two extra context frames did not help (0.84 and 0.86), so the number stays four. The 0.90 bar is reachable for a take with clear body movement, but only just.

Not changed: thresholds, sample points, image size and quality.
Terminal proof required: production calls without time-out, and an Instagram ID after a new take.
