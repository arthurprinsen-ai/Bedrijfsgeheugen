# Growth north star for all agents

What: config/growth-north-star-v1.json holds the shared target (100,000 human visitors and 10 million EUR revenue within 12 months, set by Arthur on 16 December 2026), the human-only metric definition, the data sources each growth role reads, the priority keyword clusters and the experiment rules. Four baseline rows were stored in powerhouse_growth_source_daily_v1 (windsor_searchconsole_90d, windsor_ga4_90d, first_party_human_baseline_30d, growth_north_star).

Why: agents worked from different targets and raw counts. The honest baseline is 9 clicks and 787 impressions in Search Console (90 days) and a first-party human baseline of tens to a few hundred visitors per month.

Open: the daily revenue_goal job still uses 1,000,000 EUR and needs a migration plus lock PR; the Tavily connection must be verified; 100,000 is read as cumulative visitors over 12 months and must be corrected if Arthur meant per month.
