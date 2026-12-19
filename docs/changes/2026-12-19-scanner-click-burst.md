# Scanner click burst flagged as robot

What: bg-interactie flags a batch as robot when 4+ clicks on 3+ different elements fall within 1.5 seconds.
Why: after each LinkedIn company post a link scanner produced sessions counted as human (9 of 13 between 16 and 19 December).
Privacy: timing only; no user agent or other personal data is stored.
Measure: from 2026-12-22, sessions with is_robot=false in the 10 minutes after each company post. Keep / roll back / insufficient evidence.
Open: a rule on timing alone is a heuristic; slow scanners are not caught.
