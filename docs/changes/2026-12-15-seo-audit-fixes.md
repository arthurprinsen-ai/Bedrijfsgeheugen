# SEO audit fixes

Nine sector landing pages now have a unique H1 that names the sector (English cache patch included). Eight English language-switch URLs without an English page now redirect to the Dutch page with a non-forced 302 instead of returning 404. A read-only live audit tool, `tools/content-growth/live-seo-audit.mjs`, crawls the sitemap and reports titles, descriptions, canonicals, H1s, hreflang, JSON-LD, images, thin pages and broken internal links. Roll back through a protected revert. The change does not declare growth impact.
