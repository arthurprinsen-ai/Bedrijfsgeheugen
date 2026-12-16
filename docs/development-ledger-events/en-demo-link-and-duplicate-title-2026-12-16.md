# 2026-12-16 - English demo link and duplicate blog title

- Fingerprint: `website|i18n|portal-app-link-prefixed-404|20261216-v1`
- Signal: production readback `INTERNAL_TARGET_NOT_IN_FINAL_SITEMAP:/en/portaal/demo`; live 404.
- Fix: `/portaal/` excluded from locale rewriting; one duplicate blog title replaced.
- Regression: `tests/brain-i18n-runtime-cache-bust-v1.test.mjs`.
- Review on 13 January 2027. No traffic effect is claimed.
