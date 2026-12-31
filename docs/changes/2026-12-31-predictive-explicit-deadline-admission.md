# Predictive source deadline admission

The existing predictive intelligence producer now preserves an explicit public source deadline in its evidence and excludes elapsed, same-day, malformed or unverifiable legacy zero-lead news from prospective model input. A validated future deadline is passed as a source attribute, not as evidence of a realized event. Other source and public-scope restrictions, original calibration logic, scheduler authority and governance remain unchanged.

The deliberately conservative boundary can reduce effective news coverage: compare eligible future source coverage, abstentions and new forecasts after a protected release. Existing top-N and empty-context fail-closed behavior stays intact. No historical forecast, calibration label or business result is rewritten. The patch prevents this input admission recurrence, not every possible semantic model mistake.

Regression: new adversarial replay must fail on the original code; both existing adapter/public market tests and the added replay must pass. Native Required, CodeQL, applicable preview, protected merge and exact production function readback remain separate conditions. See the [original recovery lineage](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).
