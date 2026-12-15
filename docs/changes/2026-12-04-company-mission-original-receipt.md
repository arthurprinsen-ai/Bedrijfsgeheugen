# Connect the daily company mission to its original receipt

The existing scheduled assignment reads the canonical Amsterdam business-day source receipt through the existing protected ONE BRAIN connection. It reports an accepted handoff only for a unique exact source revision, original consumer and valid receipt time. If the read is unavailable or ambiguous, the mission still waits for the original handoff. Missing sources and an unmeasured CRO outcome remain open.

Validated against the [original scheduled run](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47274796485) and [incident #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198). Rollback through a protected revert.
