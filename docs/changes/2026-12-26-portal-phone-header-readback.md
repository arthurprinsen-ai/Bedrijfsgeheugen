# 2026-12-26 Compact phone header and a readback that shows every defect

- **Header:** on phones the CSV/Excel import moved from the header to the More sheet. The header is 252 to 258px high instead of 305px (limit 260px).
- **Greeting:** the demo no longer shows "Welkom terug, SanneVandaag".
- **Readback:** the mobile check also runs after a failed desktop check. The job stays red.
- **Load:** the 28-page sweep waits 2.5 seconds between page loads. A 403 still fails; Netlify security is unchanged and nothing is bypassed.

Open: why Netlify shows the 403 is unknown. The next run on main shows whether spacing helps.
