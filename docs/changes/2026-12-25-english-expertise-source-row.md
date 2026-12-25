# Publication ledger can record the first English post

LinkedIn accepted the English post of 25 December (`urn:li:share:7542186071263211520`), but the publication ledger stayed `BLOCKED`. Its SQL trigger reads the source row directly, and that row still held JSON text from before #6619.

This migration unwraps that one row to an object. A production check showed the source then passes the existing SQL gate and matches the artifact on every compared field. No gate, text or status changes.

Open: the ledger must reach `LIVE_PROVEN` through the existing readback. Republishing stays forbidden.
