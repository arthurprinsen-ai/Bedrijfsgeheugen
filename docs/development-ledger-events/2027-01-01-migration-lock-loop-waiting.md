# Lock row for the loop board change

- Fingerprint: engineering|migration-lock|loop-waiting-versus-failure|20270101-v1
- Parent: #4198; source #6788.
- Signal: required preflight of #6789 failed on the missing row after #6788 reached production.
- Change: one row appended, capture time advanced. No SQL or runtime change.
