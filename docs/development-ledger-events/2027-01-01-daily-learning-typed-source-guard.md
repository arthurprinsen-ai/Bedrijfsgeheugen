# Development ledger — daily learning typed source guard

- Date: 2027-01-01; original [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).
- Repair: fail-closed exact canonical receipt validation in the existing regression-stage projector; preserve zero-debt threshold, 48-hour source window, private grants, scheduler and all other loop logic.
- Evaluation: 26/26 native SELECT-only synthetic regressions; historical replay 93/93 valid, 12/12 zero-debt classifications retained, 0 changed. SQL fixture contains no private production data. Source projection is not a new business result.
- Verification: exact-body drift guard, native preview and unchanged authorization, Required/CodeQL and protected merge, exact migration readback and subsequent natural original source/guard proof. Status NOT_YET_PROVEN.
- Rollback: original-owner protected forward restoration of previously reviewed function definition, subject to current-body/ACL review; no data deletion or bypass.

CI admission recovery: [PR #6785](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6785) rejected the standalone unclassified SQL fixture. The original, unchanged SELECT-only fixture is now embedded in the classified Node test with a byte-level SHA-256 assertion. Extract it with `node tests/brain-daily-learning-guard-20270101.test.mjs --fixture-sql`. The migration and authorization checks are byte-identical; no gate or scope policy was weakened.

Migration order recovery: original [native preflight](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/53108970992/job/164458662892) rejected the unapplied `20261231234421` identifier. At the verified provider snapshot, 971 applied migrations ended at `20270101100000`; the proposed `20270101103500` was absent. The exact SQL bytes and original six source tests are unchanged. Recheck provider history and source filename uniqueness on exact current main before native preview. No history-lock write or production claim before native readback.

Native provider readback: #6792 applied version 20270101113000, 972 unique version/name pairs, ordered MD5 68ebcd0149636ba56f66e0dd7ec7d554; #6795 locked that exact history on main a2f1afa3. Version 20270101103500 is too old; 20270101113001 was absent and is the candidate successor. Original SQL and fixture unchanged. NOT_YET_PROVEN.

Native preview applied 973 identities and exact candidate function body 47c507550028342b6c0a649fdb74b8e8 with original ACL; source contract rejected absent explicit revocation (job 164500794933). Reassert original ACL with REVOKE EXECUTE from PUBLIC, anon, authenticated; no new grant or exemption. New full SQL SHA256 bce73199bc1971ad02521e206a57d608f48824da890274730c20c50b492ffd6e, body unchanged. Fresh preview and production proof required.
