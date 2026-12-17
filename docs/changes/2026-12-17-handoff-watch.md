# Hourly watch on agent handoffs

- What: `powerhouse_handoff_watch_v1()` records the 21 handoff states in `bg_gezondheid` every hour.
- Why: a line could stop producing without any signal. A database job keeps running when AI sessions hit usage limits.
- Open: idle lines stay idle until real outcomes arrive; the watch does not create evidence.
