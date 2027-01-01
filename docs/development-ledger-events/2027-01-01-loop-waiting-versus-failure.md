# Loop assurance: running term versus failure
Original owner: existing loop assurance refresh (#171) and hourly social evaluator, umbrella incident #4198. Fingerprint powerhouse|loop-assurance|running-term-reported-as-failure|20270101-v1.
Baseline 1 January 2027: six RED loops, 95 social windows older than eight days still open, 446 forecasts under scheduled review, 408 executed actions without an economics row, no writer for the blog analysis receipt.
Candidate: one migration on the existing owner, one paged read in the existing store, no new scheduler, table or access. Local PostgreSQL 16 replay and contract tests pass.
Next: protected checks, Supabase preview, production readback of loop states and window counts, lock row in a separate change.
