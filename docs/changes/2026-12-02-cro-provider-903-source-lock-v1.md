# Reconcile the production migration lock

Supabase reported 903 applied migrations after the protected CRO release. Removing the newly applied identity from the provider inventory produced the same ordered version/name digest as the previous 902 lock entries. The lock records that single applied identity and the time it was observed. Application SQL and provider state are unchanged by this reconciliation. [Original CRO release](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6314)
