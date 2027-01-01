# Lock row for original social handoff receiver

Migration 20270101134500 (original_social_handoff_receiver_source_proof_v1, #6801) is applied in production and independently read back: 2027-01-01T15:15:31.234845Z, 975 provider identities versus 974 lock rows, one provider-only identity, zero lock-only and zero name mismatches. Append only that row and preserve all previous identities. No SQL or runtime change. Original terminal closure and skill projection verified; this lock correction itself is review-only until protected delivery.
