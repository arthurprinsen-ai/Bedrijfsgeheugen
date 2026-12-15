# Human traffic signal for the baseline

What: assets/meting.js no longer measures browsers driven by WebDriver (navigator.webdriver), and the script version is bumped to v6 so cached clients load it.

Why: the 30-day baseline looked like 4,700 sessions but 4,666 were single-page and tens of paths had near-identical counts, which is automated traffic with a normal user agent. Growth decisions need a clean human baseline.

Open: a server-side human-session view (two or more pages, scroll, form signal) needs a migration and a lock PR; CTA paths on the landing pages with real human sessions (home, prices, due diligence, product) follow in the next PR.
