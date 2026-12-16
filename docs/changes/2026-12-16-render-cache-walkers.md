# Build steps no longer edit the translation render cache

`apply-i18n.mjs` and `apply-cms-runtime.mjs` walked dot directories, so in CI they also edited the cached renders in `.cache/bg-static-i18n-v1`. A later build with that cache restored produced language links to `/.cache/...`.

Both walkers now skip dot directories and the render cache version is `v2`, so earlier entries are not reused. The live pages checked (`/`, `/aanmelden`, `/ai-act`, `/en/`) had no such links.
