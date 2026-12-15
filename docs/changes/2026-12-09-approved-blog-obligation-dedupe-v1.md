# Original approved blog publisher duplicate-prevention fix

Two fail-closed read-only Obligation-ID checks run before branch push and before opening a PR. Existing original PR #6293 retains its terminal writer lease. Neither main protection, approvals nor release gates are changed.
