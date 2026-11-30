# Structural locale metadata review

Obligation delivery|security|seo-locale-metadata|20261130-v1; related #4198 and #4661. Replace chained entity replacements and regex title stripping with parse5 head inspection. Decode once according to HTML title RCDATA and attribute semantics, preserve first matching meta tag, exclude metadata inside comments/scripts/templates, and use null-prototype lookup. The canonical, hreflang and link validators remain unchanged. No new dependencies.

38 prior focused SEO tests plus 13 existing repository tests (link graph, money contract, live readback and homepage pricing boundary) passed before this change (log_08T7hnqwVMwn). All 58 tests passed after seven additional locale metadata fixtures and syntax validation (log_Rfar6XeBp4kh). Full estate and dedicated locale-map suites remain unrun because their complete repository fixture dependencies are not staged in this sandbox. No native CI, fresh CodeQL, browser or production proof. Main protected=false, account plan free per log_ltYcwN3NEee9. No new PR or deployment.

Evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46321699234
