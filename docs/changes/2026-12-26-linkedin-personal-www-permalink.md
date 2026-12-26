# Public proof accepts the www address of a LinkedIn post

The first English personal post (25 December, `urn:li:share:7542186071263211520`) is public with the exact text, but stayed unproven. LinkedIn gave it a `www.linkedin.com` address, and the check only accepted `linkedin.com` or a country host such as `nl.linkedin.com`.

- The publisher and the matching database function now also accept `www`. Author, text, date and account checks are unchanged.
- The reason of a refused proof is stored in the evidence.

After the rollout the existing `audit_only` mode reads 25 December once more. That mode cannot create a post.
