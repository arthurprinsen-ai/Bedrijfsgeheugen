# Lock row for the SEO wait test

- Fingerprint: engineering|migration-lock|loop-wait-late-daily-sources|20270101-v1
- Parent: #4198; source #6792.
- Signal: main holds an applied migration without its lock row, which blocks every open change including the daily blog.
- Change: one row appended, capture time advanced. No SQL or runtime change.
