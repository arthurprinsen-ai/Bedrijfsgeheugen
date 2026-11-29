# Structural SEO link graph extraction — review candidate

Obligation: delivery|security|seo-link-graph-parser|20261130-v1; related #4198 and #4661. Existing JavaScript SARIF run 46321699234 reported bad-tag-filter and incomplete-multi-character-sanitization at link-graph.mjs. Replace regex-based stripping and anchor extraction with an iterative parse5 tree walk, skip script/style/template/noscript subtrees, accept HTML anchors only and preserve existing internal origin prefix, query/fragment removal, deduplication and graph semantics. No browser execution, HTML serialization or sanitization guarantee. Test evidence proves comments, attributes and malformed raw-text closing tags cannot count as internal links in covered fixtures.

Existing package.json declares parse5 8.1.1. Sandbox npm unavailable; exact parse5 8.1.1 and entities 9.0.0 registry tarballs retrieved and SHA-512 checked against registry metadata (log_3uqSRpI3-bYd). No dependency or lockfile change. 20 isolated tests of actual graph module and syntax check passed (log_dtfQKhmqeORZ). No whole-estate comparison, native CI or fresh CodeQL. Existing open PR body scan found no declared exact overlap but is not complete file-level validation. Other SEO text extractors remain unchanged. Main unprotected; candidate only.

Evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46321699234
