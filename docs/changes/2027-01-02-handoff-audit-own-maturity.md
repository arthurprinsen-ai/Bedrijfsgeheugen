# The handoff audit follows its own timetable

The content handoff audit raised an alarm for experiment outcomes after 8 hours, while that step only starts 8 days after measurement. Seven of the 15 red handoffs on 2 January were such early alarms.

The audit also looked back only 8 days. None of the 110 publications measured since 1 November could reach their deadline inside that window, so real misses disappeared.

Experiment and learning steps now wait for their own start and are counted separately as waiting, never as success. Measured publications stay in the audit for 14 days, so a missed deadline turns red. Alarms for publication and measurement are unchanged.

A dry run on production, rolled back, removed the 7 early alarms and revealed 9 overdue experiment outcomes. The total went from 15 to 17: the status stays red, now for the right reasons.

Side effect: the 9 overdue handoffs also count as current runtime errors in the central health view (2 to 11 in the dry run). Its overall state stayed `AMBER`.
