# 2026-12-29 — rebuild completeness

- Fingerprint: `powerhouse|recovery|production-only-objects-missing-on-rebuild|20261229-v1`
- Signal: a rebuilt database lacked 37 production objects.
- Change: one migration with existence guards; no-op in production.
- Regression: tests/brain-rebuild-completeness-20261229.test.mjs
- Open: data restore exercise in an isolated project.
