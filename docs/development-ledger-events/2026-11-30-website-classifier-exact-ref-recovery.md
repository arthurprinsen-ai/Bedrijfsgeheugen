# Website classifier: exact diff operand recovery

[Observed failure](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46503867764/job/142150412819): SEO recovery #6279 passed preflight and Netlify build parity but website classify could not resolve the immutable change head in a shallow checkout. Existing logic fetched only the base. This candidate validates both 40-hex commit identifiers, fetches only missing exact objects, and checks them again before the same diff and existing risk policy. No check is weakened. Two regression tests exercise the actual guard for missing/present and invalid/unavailable objects. Status: candidate, CI pending. Rollback: revert protected merge.

State: CANDIDATE_PENDING_VALIDATION. No production claim.
