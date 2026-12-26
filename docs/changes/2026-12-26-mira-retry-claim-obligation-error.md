# Mira retry claim: accept the obligation state a rejection leaves behind

The first live call of the second-attempt claim (PR #6634) returned 422 ORIGINAL_EXACT_CLAIM_PREFLIGHT_REQUIRED, because the router still demanded `MEDIA_ASSET_REQUIRED` on the publication obligation, while a rejected first take leaves the rejection error there. Nothing was claimed or spent. The router now accepts that rejection error for the retry claim only. The database function never checked it. The lock row for migration 20261226150000 is added in the same change, after production readback.
