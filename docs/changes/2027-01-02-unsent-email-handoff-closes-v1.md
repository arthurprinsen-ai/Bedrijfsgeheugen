# Unsent email handoffs get an honest end state

An expired or skipped email action without any sending evidence now closes as `CANCELLED` with stage `EMAIL_ACTION_CLOSED_NOT_SENT`. A past day without a prepared newsletter closes as `NO_NEWSLETTER_PREPARED_DAY_CLOSED`.

Sent mail without an independent readback stays open. No email is sent, no permission changes and nothing counts as a result. If an action is revived, its handoff opens again.

A dry run on production, rolled back, closed 194 email handoffs and 53 newsletter days and left the other open handoffs untouched.
