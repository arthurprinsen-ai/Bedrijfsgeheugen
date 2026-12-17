# History window reads driver dates — 17 December 2026

Obligation: `content-loop|history-window|calendar-date|v1`.

Artifact and published-decision dates are converted to calendar days before the history windows compare them. This is the root cause behind #6542 and #6544: the recent company history was always empty. No gate changed.
