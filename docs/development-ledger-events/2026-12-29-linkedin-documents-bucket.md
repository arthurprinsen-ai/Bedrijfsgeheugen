# Development ledger event — LinkedIn documents bucket

- Date: 2026-12-29
- Obligation: `powerhouse|linkedin|document-store-refuses-pdf|20261229-v1`
- Delivery lane: backend
- Root cause: bucket `media` refuses PDF files and the upload error was ignored.
- Regression: `tests/brain-linkedin-documents-bucket-20261229.test.mjs`
- Rollback: revert the change; the empty bucket is harmless.
- Terminal proof required: LinkedIn post ID with the document attached, read back.
