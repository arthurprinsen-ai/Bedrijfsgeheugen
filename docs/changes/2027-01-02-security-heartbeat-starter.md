# Site security evidence is renewed on time

GitHub started the site probe 8 times in 48 hours. Evidence is valid for 45 minutes, so it was current 13.9% of the time. The existing commercial heartbeat on Netlify ran 577 times in the same period, with a longest gap of 10.4 minutes. It now renews the evidence when 17 minutes or less remain.

The probe, the validation, the 45 minute lifetime and the readback are the same. A failed probe stores nothing, so missing proof still expires. The public route still accepts only the protected GitHub workflow. Replayed on the 577 real ticks there is no gap; that is a simulation until production shows it.

Limit: an open site warning stays a warning. This change makes the evidence current, not green.
