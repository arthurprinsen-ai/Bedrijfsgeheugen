# Sunday delivery of verified personal perspectives

- Fingerprint: `powerhouse|publication-recovery|linkedin_personal|personal_source_proof_required|v1`
- Parent: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198
- 2026-12-20 baseline: the daily personal obligation was planned and blocked without a dispatch. The selector and both deployed source gates excluded Sundays. Company delivery already has a receipt.
- Change: only the verified external perspective becomes eligible on Sundays from 2026-12-20. Earlier dates and personal fact classes retain their existing restrictions.
- Regression: `tests/brain-personal-external-source-class-20261216.test.mjs`. Validate migration against the exact existing function in preview. Stop if its definition differs. Verify production migration identity before updating the lock.
- Deploy both consumers through protected release, then check selector and runtime parity. Resume only today's open personal obligation within the approved window. Preserve original story and author checks. Never replay a company delivery.
- Measure confirmed unique Sunday posts per scheduled Sunday and cross-channel duplicates. Review 2027-01-17. No delivery or effect claimed.
