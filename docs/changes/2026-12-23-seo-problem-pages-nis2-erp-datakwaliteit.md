# 2026-12-23 - Three problem pages: NIS2, ERP switch, data quality

Arthur approved the keywords on 2026-12-23. Three of the six waiting SEO-switch topics now have a page. The other three (financing, integration after an acquisition, key-person risk) follow in the next run because of the limit of 3 site changes per day.

| Page | Primary keyword | Role | Cluster parent |
|---|---|---|---|
| `/nis2-richtlijn-mkb` | nis2 richtlijn | support, discover | `/ai-adoptie` |
| `/erp-overstap-mkb` | erp overstap mkb | support, consider | `/afas-koppeling` |
| `/datakwaliteit-mkb` | datakwaliteit verbeteren | support, consider | `/ai-adoptie` |

- Each page has an NL route and an EN peer (`/en/<slug>`) generated at build from the exact-string cache `config/bg-static-i18n-en.d/2026-12-23-problem-pages-nis2-erp-datakwaliteit.json`.
- Primary CTA unchanged: the free Frisse Blik (`/frisse-blik`). No price or result claim is added.
- NIS2 content states what is in force and says "no legal advice". No claim about a specific fine or exemption.
- Registered in sitemap, netlify redirect, `site/seo-order-expansion.json`, `site/seo-locale-revenue-map.json`, `site/seo-baseline.json`, `seo-status.json`, `config/website-release-risk.json`, the resolver `intent-owners.json` projection and `tools/clusters.mjs`.
- Gate: full local build, `SEO_TECHNICAL_GATE pages=328 issues=0 blocking=0`. No rule was loosened.
- Review date 2027-01-20 on Search Console impressions/clicks and human sessions to `/frisse-blik`. No effect is claimed.
