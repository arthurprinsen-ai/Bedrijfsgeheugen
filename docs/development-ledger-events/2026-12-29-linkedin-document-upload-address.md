# Development ledger event — LinkedIn document upload address

- Date: 2026-12-29
- Obligation: `powerhouse|linkedin|document-upload-address-unknown|20261229-v1`
- Delivery lane: backend
- Root cause: the address check was written from documentation and never compared with a live reply.
- Regression: `tests/brain-linkedin-document-media-20261207.test.mjs`
- Rollback: revert the change.
- Terminal proof required: LinkedIn post ID with the document attached, read back.
