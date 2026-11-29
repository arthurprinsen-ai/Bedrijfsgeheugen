# Provider entitlement and protected inventory diagnostics

Obligation: delivery|recovery|provider-entitlement-diagnostics|20261129-v1; parent #4198. Existing exact OID PR #6237 remains unchanged. BG169 run 46315540830 failed native protection HTTP 403. Distinguish entitlement from ordinary permissions and rate exhaustion; failed native branch/ruleset inventory blocks promotion with exit 78 and diagnostic evidence, not an empty inventory. Diagnostic helper loaded from immutable workflow revision.

CodeQL Python job 141529262321 reported code scanning not enabled and Actions API access denied. Independent GET code-scanning/default-setup returned 403 (log_0Qm6lPXbw3-7). The existing workflow lacked actions: read; add only this read permission to the existing CodeQL workflow without weakening analysis, security-events: write, or failure handling. Provider code scanning enablement remains independently blocked. This change does not establish that the API error is solved.

14 isolated regression tests and YAML parse passed (Composio log_AY8EFrJNANbU). Candidate-only evidence. No production authorization, merge or deployment claimed. Preserve private visibility and independently verify native protection and code scanning before promotion.

Evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46315540830/job/141513319057 and https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46321073698/job/141529262321
