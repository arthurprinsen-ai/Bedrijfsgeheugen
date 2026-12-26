# 2026-12-26 Final portal release check survives a broken connection

The last step of the portal readback retries at most twice when no response arrives, and logs the technical cause. A 403, another status or another release still fails at once.
