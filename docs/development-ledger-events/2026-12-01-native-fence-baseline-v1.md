# Exact native fence baseline

Incident #4198: live read-only Composio inventory at main f9ee5042fc36557bf8ed06565a373f6372bca026 reports strict protection, four required Actions checks, zero required approvals with stale-review dismissal, no rulesets or effective rules in returned inventory. No dedicated promotion context is present. Correct the read-only classifier to require all four checks and recognize only the exact known zero-review shape. Unknown review fields, bypass allowances, missing checks, changed protection and extra contexts remain rejected. All 24 local regression tests passed (mocked transport; isolated canary replay). No provider settings, workflow, credentials, grant, lease or writer branch changed. Exclusive authority remains false even if the dedicated context is present. Dedicated release-App inventory and production verification remain required.

State: CANDIDATE_PENDING_VALIDATION.
