# Provider entitlement and protected inventory diagnostics

Obligation: delivery|recovery|provider-entitlement-diagnostics|20261129-v1; parent #4198. Existing exact OID PR #6237 remains unchanged. BG169 run 46315540830 failed native protection HTTP 403. Distinguish entitlement from ordinary permissions and rate exhaustion; failed native branch/ruleset inventory now blocks promotion with exit 78 and diagnostic evidence, not an empty inventory. The diagnostic helper is loaded from the immutable workflow revision. No protection or required check is weakened.

13 isolated regression tests and YAML parse passed (Composio log_9KgXA9EgSfJ0), including the trusted-source test and mocked provider responses. This is candidate-only evidence. No production authorization, merge or live deployment claimed. Preserve private visibility and independently read back native protection before promotion.

Evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46315540830/job/141513319057
