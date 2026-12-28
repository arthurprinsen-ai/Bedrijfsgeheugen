# Instagram: use the connection that belongs to our key, and name its owner

On 28 December the final check passed, but reading the Instagram account failed with HTTP 400. The publish right was not used and nothing was posted.

Causes, both confirmed against the provider:

1. The configured account ID belongs to another Composio project. Our API key gets 404 for it.
2. Composio requires `user_id` with a connected account. The Instagram calls did not send it, and the error was stored as `[object Object]`.

Change: a configured ID that answers 404 leads to discovery. Every call names the owner. The account must still report exactly `bedrijfsgeheugen.nl`. Provider errors are readable. A failure before the publish right is touched keeps the same claim open; the claim of 28 December continues only with proof that no right was used and no post can exist.

Not changed: publish right, uniqueness, pre-publish review and read-back of the Instagram ID.
