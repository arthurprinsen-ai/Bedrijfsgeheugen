# LinkedIn document: accept the real upload address

With the new PDF store the document was stored and registered at LinkedIn. The upload then stopped: LinkedIn returned `/dms-uploads/sp/v2/<document ID>/ads-uploadedDocument/<code>/0`, while the check only knew the documented shorter form. Nothing was uploaded or posted.

Change:

1. The live form is accepted only on `www.linkedin.com` and only when it contains the exact registered document ID. The documented form stays valid.
2. A rejected address was never used. The checkpoint says so, and exactly one new registration may follow. A third is impossible.

Not changed: approval, independent review, publish right, uniqueness and read-back.
