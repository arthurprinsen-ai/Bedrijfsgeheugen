---
name: powerhouse-netlify-production-truth
description: Use for every Bedrijfsgeheugen/Powerhouse Netlify production delivery, recovery, readback, credential incident, exact-SHA verification and terminal live claim.
---

# Powerhouse Netlify Production Truth

## P0 2026-11-02 — atomic System Map and immutable Portal app entry

Original incident #4439 / BRAIN #41428302145: a generated `platform/system-map/canonical-system-map.mjs` digest and the immutable `portal-v2/index.html` `./app.js?bg_explain=` cache key diverged and caused backend tests #2917/#3162 to fail repeatedly. Every authorized source/inventory/Portal change MUST run the existing `node scripts/brain/portal-explanation-inventory.mjs --write` in the same protected source candidate. Its one canonical digest must update **both** tracked Map and Portal app entry deterministically; do not hand-write old hashes or emit a second cache-busting authority. The original `tools/delivery/assert-system-map-integrity.mjs` MUST compare both tracked paths after twice regenerating and fail closed on drift; verify current protected main, Required/BRAIN/CodeQL, exact Netlify deployed SHA and a real browser readback before setting live/green. Regression: `tests/brain-portal-entry-system-map-atomic-stamp-20261102.test.mjs` checks unchanged repeat, changed-source restamp and no-write fail-closed. Never bypass login/tenant boundaries, no fake sales/customer outcome, no additional release agent/scheduler, no assertion removal.

Fingerprint: `netlify-auth-recovery-exact-sha-provider-proof-20260925-v1`.

## Mandatory production truth model
Powerhouse separates source/merge truth, provider deployment identity, functional production proof, and learning/skill/ledger closure.

## Netlify authentication incidents
- Classify Netlify `401 Unauthorized` as authentication/credential failure before changing product code.
- Temporary MCP proxy paths are expiring transport credentials, not durable deploy authority.
- Preserve provider errors as evidence and return recovery to the canonical protected-main lineage.

## Immutable provider evidence
When Netlify reports `state=ready`, `context=production`, and an observed `commit_ref`, persist that provider identity as immutable checkpoint evidence.

A later cancelled or superseded verifier does not erase already observed provider evidence.

## Functional proof remains separate
A cancelled, skipped or superseded browser/readback job never becomes functional proof. Resume only the missing functional gate on the newest canonical lineage.

If production advances, keep earlier exact-SHA evidence as historical containment proof and verify the new current production state separately.

## Terminal closure
Only claim `LIVE_BEWEZEN` when all applicable gates are green: protected merge, exact provider identity, required functional readback, and canonical learning/writeback.

Canonical learning: `brain/learning/netlify-auth-recovery-exact-sha-provider-proof-20260925-v1.json`.

## Deploy-preview 403 isolation

Fingerprint: `netlify-preview-403-broad-browser-local-authority-20260925-v1`.

Netlify deploy-preview is authority only for targeted routes that the preview-readiness gate has positively proven reachable.

Full-site visibility sweeps, broad header/menu checks and broad high-risk browser contracts must run against the exact locally built candidate for the same candidate SHA. A provider-side preview `403` on an unrelated route is never a UI/layout regression.

Required pattern:
- targeted affected-route proof may use the route-ready Netlify preview;
- broad/full-site browser proof always uses the exact local candidate;
- provider access failures remain provider evidence and cannot be converted into page-regression evidence;
- regression test: `tests/delivery-website-browser-runtime-single-install.test.mjs`.

## Executable build-transformer gate

Fingerprint: `delivery-terminal-release-marker-mobile-i18n-v1` revision 2.

When a recovery changes a build-time JavaScript transformer:
- source-token/regex tests are not sufficient;
- run `node --check` on the transformer;
- execute it against a minimal representative fixture;
- assert the intended DOM/string mutation and idempotence;
- if OIDC succeeds but both linked and exact-source Netlify deploys fail during `building site`, classify the incident as a build-content failure before changing deploy credentials or transport.


## NL/EN runtime asset completeness

Fingerprint: `netlify|public-i18n|asset-completeness|v1`.

Netlify production readback for public NL/EN must distinguish build-source intent from final deployed HTML.

Required:
- verify `assets/i18n.css` and `assets/js/i18n.js` independently in the final deployed page;
- a single shared marker such as `data-bg-i18n-asset` cannot prove both assets exist;
- if CSS is present but the runtime script is missing, classify this as build-transform incompleteness, not a navigation-host defect and not a Netlify authentication defect;
- after runtime presence is proven, verify the active mobile host and visible language selector;
- terminal proof is exact Netlify `commit_ref === main` plus successful pricing/browser NL → EN → NL roundtrip.

Canonical learning: `brain/learning/i18n-v18-mobile-host-production-20260925-v1.json`.

## Current-pointer truth versus hidden DOM diagnostics

Fingerprint: netlify|terminal-truth|current-pointer-browser-visibility|v1.

Netlify terminal production truth is sampled from the current production pointer, never from the deploy that happened to be current at the start of a recovery.

Required closure tuple:
1. protected GitHub main SHA;
2. Netlify current deploy is ready in production;
3. Netlify current commit_ref equals that exact current-main SHA;
4. canonical current-SHA Production Release Readback + Production Source Snapshot are green;
5. user-visible interaction proof is green for interaction-class changes.

For NL/EN incidents, the literal string Switching language failed. Try again. may exist as hidden fallback copy in the deployed DOM. Do not classify a mere source/DOM string hit as an active production failure. The failure oracle is that the canonical browser verifier exposes the message in visible body text during real locale switching. Keep the verifier fail-closed: if the message becomes visible, English content remains Dutch, the route fails, or roundtrip navigation fails, production is not proven.

Canonical learning: brain/learning/2026-09-25-live-bewezen-exact-main-atomic-proof-v1.json.


## Short-lived Netlify fallback proxy refresh

Fingerprint: `netlify-fallback-proxy-refresh-20260925-v1`.

When Production Source Snapshot reaches the exact-source `@netlify/mcp` fallback:
- never assume the proxy acquired before linked-build/provider polling is still valid;
- reacquire GitHub OIDC and a fresh bridge proxy immediately before the fallback upload;
- bind the fresh proxy to the upload and subsequent provider watch;
- classify a fallback `401 Unauthorized` as transport credential expiry before treating it as a site/build defect;
- persistent authentication failure remains fail-closed;
- terminal success still requires protected-main/provider identity and canonical browser readback.

## Production build parity includes environment

Fingerprint: `netlify-production-build-parity-20260925-v1` revision 2.

"Same build" means the same production-critical command chain **and** the same fail-closed environment semantics. In particular:
- `STATIC_I18N_NETWORK=0`;
- `STATIC_I18N_REQUIRE_CACHE=1`;
- production-equivalent Node version;
- the exact pricing/i18n/localized-route/sitemap/release-evidence chain.

A parity job that disables a production guard is not parity and may not authorize merge. If Netlify fails after a supposedly green parity run, compare environment flags before changing content or credentials.


## Pre-merge build-parity ownership

Fingerprint: `netlify-premerge-build-parity-test-ownership-v1`.

Production build failures that are reproducible from repository state must be prevented before merge.

Required:
- every committed regression test introduced by a website/recovery lineage is wired into at least one canonical CI workflow;
- Required test validates the fail-closed static English cache with `STATIC_I18N_NETWORK=0` and `STATIC_I18N_REQUIRE_CACHE=1` before a material full-suite candidate may pass;
- a missing i18n cache entry is a content/build defect and must be repaired in the same candidate lineage before merge;
- do not use a production deploy as the first place where deterministic build parity is evaluated;
- transport/auth recovery and content/build recovery remain separate classifications.


## Static i18n cache completeness is part of production truth

Fingerprint: `netlify-static-i18n-cache-terminal-20260930-v1`.

When `STATIC_I18N_REQUIRE_CACHE=1`, every translatable string selected by the canonical localized-route builder must exist in the merged static English cache before production promotion.

Required recovery pattern:
- reproduce the exact current-main production command chain locally or in CI;
- derive missing strings from the same public-route selection and translation semantics as `tools/site-shell/build-localized-routes.mjs`;
- add only the missing cache entries; never disable `STATIC_I18N_REQUIRE_CACHE` or enable network translation in production to bypass the gate;
- include new strings introduced indirectly by shared shell/build transforms and SVG/text content that the compiler actually traverses;
- run the production-equivalent cache validation before allowing another Netlify promotion;
- keep deployment transport/auth recovery separate from build-content recovery.

A production build failure caused by an incomplete static i18n cache is a build-content defect, not a Netlify credential defect. Repeated deploy retries without completing the cache are prohibited.

## Explicit public locale navigation

Fingerprint: `website|i18n|explicit-public-locale-navigation|v2`.

When the public language control is activated: persist the target locale, prevent implicit/default link navigation, resolve the canonical localized href, close menus, then explicitly navigate with `location.assign(href)`. Mobile navigation may mutate its host during the click, so default anchor behavior is not sufficient production proof.

Regression: `tests/brain-i18n-persistent-navigation-v1.test.mjs`.
Production canary: `tools/site-shell/verify-pricing-i18n-production.mjs`.
Terminal proof: exact-main Netlify production plus successful NL → EN → NL browser roundtrip.


## Independent public-browser fallback readback

Fingerprint: `production-readback|independent-browser-fallback|zenrows-v1`.

Native browser/tool access to `bedrijfsgeheugen.nl` is not itself a production health oracle. If the default public browser cannot open the domain, Powerhouse must continue the same terminal readback through an independent external browser/fetch provider instead of stopping or reporting only Netlify provider readiness.

Canonical fallback order:
1. default public browser/readback;
2. independent ZenRows browser or JS-rendered scrape against the public custom domain;
3. exact Netlify production/deploy URL readback as provider-correlated fallback;
4. provider state only is insufficient for functional closure.

For SEO/indexation checks, independent public readback must inspect the actually served response and, where JavaScript can mutate state, both:
- raw server HTML; and
- JS-rendered browser state.

Required SEO proof for bilingual money/support pages includes:
- reachable public URL;
- correct `html[lang]`;
- self-canonical;
- reciprocal `hreflang=nl`, `en`, `x-default`;
- intended title after JavaScript execution;
- intended description and keyword/intent-owner markers;
- sitemap membership for both locale canonicals and reciprocal sitemap hreflang.

A JS-rendered title that differs from raw HTML is a runtime SEO defect, not a successful readback. Legacy SPA title mutators such as `#bg-tabtitel` may not overwrite static localized canonical titles.

When a native browser is blocked but ZenRows succeeds, the ZenRows result is valid independent public-browser evidence and must be used instead of claiming that public readback is unavailable.


## Build-once tree-addressed production reuse

Fingerprint: `netlify|build-once|tree-addressed-prebuilt-reuse|v1`.

For Netlify-hosted website/portal/runtime changes:
- the canonical deterministic transform order lives only in `tools/ci/netlify-build-entry.mjs`; production, deploy-preview and exact-local fallback delegate to it;
- Required may publish a prebuilt bundle only after the exact candidate build and artifact contracts are green;
- artifact identity is the Git **tree SHA**, not a commit SHA, so a squash/merge commit may reuse output only when its complete source tree is byte-equivalent to the proven candidate;
- production reuse requires a non-expired artifact from a successful same-repository `Required test` run, matching manifest tree SHA and archive SHA-256;
- verified reuse still travels through the authorized Netlify Build API path so Functions/Edge packaging remains Netlify-owned;
- the provider build may skip deterministic site transforms only after the verified marker is present; it must restamp final main `commit_ref`, production context and actual deploy id;
- missing, stale, cross-repository, failed-run, tree-mismatched or hash-mismatched artifacts are cache misses, never deploy authority: fall back to the full canonical build;
- static localized-route render caching must be content-addressed and include source HTML (with release identity normalized), translation cache, public-route topology, SEO locale map and builder implementation.

Regression: `tests/brain-netlify-prebuilt-artifact-reuse-v1.test.mjs`.


## Native Git is the primary production authority

Fingerprint: `netlify|production-authority|native-git-primary|jit-fallback|v1`.

For Netlify-hosted production changes:
- treat the existing Netlify Git integration as the canonical first deployment authority;
- wait boundedly for exact-main `release.json` production identity before invoking any fallback transport;
- only after native Git non-convergence acquire GitHub OIDC and a fresh JIT bridge proxy;
- keep exactly one exact-source `@netlify/mcp` upload fallback;
- never reintroduce a second linked-build trigger lane;
- classify bridge non-200 responses explicitly, re-read production for a race, then fail closed if neither native production nor fallback authority is proven.

A PRIVATE interactive Netlify MCP connection is not project-visible provider authority for the Supabase bridge and must never make an otherwise healthy native Git deployment false-red.

Canonical learning: `brain/learning/2026-10-07-netlify-native-git-primary-authority-v1.json`.
Regression: `tests/brain-netlify-git-deploy-first-v1.test.mjs`.


## Serverless runtime secret API at protected Portal boundaries

Fingerprint: `netlify|serverless|runtime-secret-api|portal-auth-proof|v1`.

For Netlify **serverless Functions**, runtime secrets and configuration must be read through `process.env`. `Netlify.env` is an Edge Functions environment API and must not be used as a serverless secret reader.

When a real Netlify Identity production proof reaches a protected Portal Function and then returns its explicit missing-service-credential 503, classify the runtime environment API before changing authentication, tenant logic or underlying data. Do not add another secret alias to conceal the mismatch.

For `/api/portal-ondernemersdata` specifically:
- keep the normal `getUser()` + server-side tenant boundary unchanged;
- keep the existing Supabase credential aliases and fail closed when none is present;
- enforce `process.env` via `tests/portal-authenticated-production-proof.test.mjs`;
- terminal green still requires the exact-main authenticated production proof receipt with HTTP 200 and synthetic-user cleanup.

Historical learning: `brain/learning/2026-09-21-netlify-serverless-env-api-v1.json`.
Recurrence learning: `brain/learning/2026-10-07-portal-authenticated-production-503-serverless-env-v1.json`.

## Mobiele CLS: exacte bronherleiding zonder groen-bypass (2026-10-22)

Fingerprint: `website|mobile-cls|en-blog-afas-api|20261022-v1`.

Bij `standalone-visibility-check.mjs` op `/en/blog/afas-api` is in Required PR #4606 CLS 0.111 bij mobiel 390×844 gemeten, boven de onveranderlijke acceptatiegrens 0.100. De checkoutcontrole slaagde bij de herstart, maar deze afzonderlijke brononzekerheid blijft rood.

Verplichte diagnose voordat CSS of content wordt veranderd: bewaar de echte layout-shift `entry.sources` inclusief elementselector en previous/current rectangles; noteer welke DOM-elementen de verschuiving veroorzaken. Houd de reporter begrensd (maximaal 12 samples in geheugen, 8 naar de controle, 1.800 uitvoertekens bij rood), voer exact dezelfde routes, viewports en CLS-limiet uit en produceer geen verzonnen bronattributie als de browser geen sources levert.

De diagnose is uitsluitend meetinstrumentatie. `CLS > 0.100` blijft **release-blocking**; niet boven de limiet gaan zitten, geen uitzondering voor de AFAS-route en geen extra scheduler, providerpublishing of parallel foutregister. Alleen herstel van een bewezen DOM/CSS-oorzaak met herhaalde volledige browserregressie, exact-head Required/CodeQL en Netlify-productiereadback mag het incident `PROVEN` maken.

Regressie: `tests/brain-mobile-cls-attribution-20261022.test.mjs`. Incident authority: `public.brain_failure_registry`, issue #4215 en originele website PR #4606.


## 30-10-2026 — 15-loop portal admin production readback in bestaande Identity-deployproef

**Incident:** #4918. De bestaande portal-auth production proof controleerde twee tenants maar niet `/api/powerhouse-one-loop-assurance`. Een geldige commit/deploy en generic `PORTAL_AUTHENTICATED_PRODUCTION_PROOF_V1=PROVEN` zijn geen bewijs dat de 15-lussenroute admin-only veilig werkt. Dit is één ontbrekende **verificatiegrens**, geen tweede Powerhouse-executor.

**Verplichte run:** hergebruik dezelfde `deploySucceeded`-hook, officiële Netlify Identity admin API en dezelfde korte twee synthetische tenantaccounts van `platform/api/portal-authenticated-production-proof-core.mjs`. Role-provisioning alleen via door admin beheerde app_metadata. Signed JWT voor tenant-a moet `powerhouse-admin` claimen, tenant-b mag dat niet. Op identiek immutable deploy: admin GET moet `READBACK_COMPLETE` met 15 brongebonden loops, consistente counts en `overallStatus` hebben; tenant-b GET = 403 POWERHOUSE_ADMIN_REQUIRED; unauth GET = 401 UNAUTHENTICATED. Beide synthetische accounts worden in `finally` verwijderd. Een rode bron is een **geldige betrouwbare waarneming**, niet een mislukte API-test.

**Gescheiden uitkomstgates:** `one_loop_assurance_proof=PROVEN` uitsluitend als alle drie onafhankelijke readbacks én cleanup zijn bevestigd; anders `UNVERIFIED`, mét foutcode. De algemene portaalauth en netto-deploy kunnen onafhankelijk PROVEN blijven, maar betekent nooit 15/15 GREEN, LinkedIn/Mira/blog gepost of gerealiseerde orders. BRAIN-incidentfingerprint/herstel/preventie en menselijk ontwikkellog blijven de bestaande exclusieve lineage. Geen nieuwe scheduler, globale adminrol uit user_metadata, tokenlogging, gefingeerde provideruitslagen of versoepelde rollen. Test `tests/portal-authenticated-production-proof.test.mjs`; document `docs/changes/2026-10-30-one-loop-admin-production-proof.md`.

## 2026-10-30 — bewezen terminale 15-loop-productiepoort, businessguard blijft zelfstandig

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1

De oorspronkelijke terminale releaseproof is **independently PROVEN**: PR #5184 exact protected main `c986ae2a49c09daf349ae365e95c7fbc31a1f8ba`, Netlify READY deploy `6ae45d9944f9ea2b285e27f3`, originele Production Release Readback run `41030754918` met providerbewijs `one_loop_assurance_proof=PROVEN` en 15 actuele bronlussen (9 GREEN, 1 AMBER, 5 RED) om 2026-10-30 09:06:13Z. De eerdere ontbrekende nested-proof was een werkelijk incident; historische `brain/learning/2026-10-30-one-loop-deploy-proof-release-guard-v1.json` mag zijn oorspronkelijke OBSERVED-bewijs NIET retroactief omzetten in een zogenaamd eerdere success.

Iedere bestaande Netlify-, Powerhouse-, Portal-, CRO- en SkillOps-agent moet exact gescheiden bewijsvelden aanhouden: `MAIN_MERGED`, `NETLIFY_READY_EXACT_SHA`, `GENERIC_PORTAL_AUTH_PROVEN`, `ONE_LOOP_ADMIN_PROOF_PROVEN`, `ORIGINAL_15_LOOP_GUARDS`, `CRO_7_COMMERCIAL_GATES`, `EXTERNAL_PROVIDER_OUTCOMES`, `NATURAL_LEARNING_APPLIED`. Een software-release met 5 rode lussen blijft overkoepelend `RED`. De oorspronkelijke CRO admin-API kan niet als onafhankelijk getest worden beschouwd alleen omdat de andere one-loop-route haar tenantchecks doorstaan heeft. Als bewijs ontbreekt, `UNVERIFIED` en een bestaande owner-obligation, nooit een ander scheduler-/providerpad of verzonnen status.

Borg de natuurlijke productiecheck en volgende regressies via bestaande `brain_failure_registry` / `brain_promote_failure` met CAS, originele GitHub-release, menselijke development ledger en huidige Portal V2. Testcontract `tests/brain-one-loop-terminal-live-receipt-20261030.test.mjs`. Geen tweede writer, OAuth-omzeiling, betalingen, duplicate posts of wijziging van bestaande 15 bronguards.


## Canonical build-engine classification and phase proof — P0 #5241 (1 November 2026)

Fingerprint: `netlify|production|build-exit2-parity-misclassification|20261101-v1`.

- `tools/ci/netlify-build-entry.mjs` is **executable production code** even though other `tools/ci/` scripts are governance. It MUST force the existing Required `netlify_build_parity` build, not a documentation-only acceptance.
- When the original source-to-Netlify deployment fails after authorized transport, separate genuine build failure from OAuth/proxy failure. Do not retry an unchanged source merely because the broad provider exit code is 2.
- Capture the exact first `NETLIFY_BUILD_PHASE_FAILURE` phase and exit code, the protected source SHA, provider build/deploy ID and failed run; no secrets, recipient information, or guessed cause. The same canonical build engine must stay fail-closed and use `STATIC_I18N_NETWORK=0` and `STATIC_I18N_REQUIRE_CACHE=1`.
- Correct the observed source-phase failure under the original protected PR, rerun real parity plus regression, then only the original Production Source Snapshot may promote main; require independently verified `ready`, deploy ID, `release.json` and browser readback before LIVE. Do not create a parallel publisher or scheduler.

Regression: `tests/brain-netlify-production-phase-proof-20261101.test.mjs`. Learning: `brain/learning/2026-11-01-netlify-build-phase-parity-p0-5241-v1.json`.

## Original incident status stays separate from proven production — P0 #5241 (1 November 2026)

Fingerprint: `powerhouse|portal|netlify-live-versus-unresolved-build-incident|20261101-v1`.

- The existing **admin-authenticated** Powerhouse delivery page must read the original GitHub incident #5241 through the original `/api/powerhouse-observability` service and display its open/closed state separately from the exact-current Netlify release.
- Even with a matching GitHub main SHA, provider `ready`, full pricing/browser proof and successful prebuilt promotion, the earlier full-build provider `exit 2` remains diagnostic debt until the first failed phase, source repair, historical replay and regression are independently evidenced. An incident cannot disappear because a later release succeeds.
- When GitHub is unavailable, issue identity/state is unexpected, or release evidence is incomplete: label **unverified**, not resolved. Do not infer third-party sends, lead conversions or orders from release success.
- Retain one incident ID, one release owner, canonical Brain learning and Heartbeat visibility. No new incident registry, schedule, fail-open provider probe, token or duplicate deployment authority.
- Regression: `tests/brain-original-netlify-incident-portal-20261101.test.mjs`; learning: `brain/learning/2026-11-01-netlify-release-incident-portal-truth-v1.json`.

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1

## Original Portal System Map cache coherence — 2026-11-02

`portal-v2/index.html` must reference `./app.js?bg_explain=<current original generated explanationInventory.contentHash>`. Otherwise a browser can serve stale JS for the new owner-only ONE BRAIN incident card despite Netlify production READY. Do not hardcode a historic digest or bypass protected System Map generation. Reject incorrect release until `tests/brain-portal-control-plane-bootstrap-20261029.test.mjs` and `tests/brain-postmerge-backend-incident-triage-20261102.test.mjs` pass. Provider deployment identity, authenticated UI readback and original commercial outcomes are separate evidence gates.

## 2026-11-02 tablet consent overlay versus business-first H1 (original Required)
PR #5248 original browser job `125144564373` reported `Public page visibility failed` for `/` and `/en` at 768×1024: `h1 is visually occluded by button#bgCookieDeny.bgDeny`. Cause: new business-value section before the existing H1 moved the heading's visibility probe into the fixed centered GDPR banner's hit area. Correct original consent **presentation**, not the test oracle: keep the existing deny/accept buttons accessible and readable; at tablet widths present the original cookie dialog as a narrower right-aligned panel so the main heading remains unobscured. Never hide the consent dialog, preselect acceptance, disable the page-visibility gate or weaken independent tablet/mobile/desktop/browser-readback. Contract test: `tests/brain-site-shell-homepage-daily-steering-positioning.test.mjs`; independent proof: original `tools/site-shell/standalone-visibility-check.mjs` in protected Required. Original ONE BRAIN failure fingerprint `website|tablet|cookie-consent-overlays-main-heading|20261102-v1`, initially OBSERVED; promotion to PROVEN requires real protected merge and Netlify public browser readback.


## 2026-11-02 — business-value block must not push canonical first-screen hero out of view
Protected PR #5248 original website/browser job `125148273211` rejected the initial home-page rendering on phone, tablet, small and wide desktop: `UI visual regression failed: / ... initial: visible-ratio` across all viewport profiles. Root cause: an early value-first website patch inserted an extra large panel at the **start** of `<main>` before the existing lead hero, hiding or shifting the original H1 outside the measured initial view. Prevent the recurrence by preserving the original hero and rendering the secondary customer-value explanation **after the entire original first hero section** in the existing final homepage copy pass. Keep actual viewport height, visible-ratio thresholds, cookie consent, source cache and original browser guards unchanged. Test `tests/brain-site-shell-homepage-daily-steering-positioning.test.mjs`, then original protected browser/checkout/visible-route regression in CI. Register the exact occurrence in original ONE BRAIN fingerprint `website|first-fold|value-section-pushes-homepage-hero-offscreen|20261102-v1`; no false green before independently observed Netlify production readback.


## Exact V18 hero token and generated-HTML regression, 2026-11-02
The original final static Netlify build transforms the source homepage into a V18 page shell: `<main><div class="page active"><section class="hero-video hero-inspiration" data-bg-component="hero"><div class="hero-video-shade">...<div class="hero-video-content"><h1>...</h1>`. In original Required run `41408833272`, `main h1` failed **all seven** viewport visible-ratio guards because a naïve `\\bhero\\b` CSS class regex matched the substring of `hero-video-shade`, and the value panel was inserted *inside the video hero before H1*. This is a separate, independently observed root in the existing first-fold incident fingerprint `website|first-fold|value-section-pushes-homepage-hero-offscreen|20261102-v1`.
**Prevent recurrence:** CSS selectors used for positioning must match **complete space-delimited class tokens**, never a word-boundary prefix of hyphenated classes. Video hero fallback must place any added content **after the entire original `<section data-bg-component="hero">`**. Extend the original `tests/brain-site-shell-homepage-daily-steering-positioning.test.mjs` with exact **built V18-shaped** fixture, not only unbuilt source `index.html`; independently verify unmodified `config/ui-visual-regression.json` (all seven viewports, H1 >= 0.98 visible), no cookie consent bypass, no missing provider proof, and original Netlify deployment SHA. Original ONE BRAIN `brain_observe_failure` occurrence run `41408833272` was inserted and independently read back as OBSERVED; never promote to proven on a green unit test alone.

## 2026-11-05 — releasebewijs en nood-back-updeploy niet verwarren (incident #4447)

**Originele owner:** `.github/workflows/production-source-snapshot.yml`, originele GitHub/Netlify-bron en bestaande OIDC-Supabase `netlify-deploy-bridge`. Behoud de bestaande exclusieve releasewriter en de bestaande cron; start geen tweede executor of geforceerde deployment om een controletabel groen te maken.

**Afzonderlijk bewezen:** beschermd PR #5474 is gemerged op SHA `c6a2718e0de7eea4fdb87fe2a54026db21dfc218` met Required #42079562310 en CodeQL #42079562134 groen; Netlify publiceerde bij die SHA productie-deploy `6aecc573342de9b9ea08a889`. De natuurlijke originele releasejob #42082695121 publiceerde de latere `main`-SHA `93a4a4554961b08d30d3ae4d4d21bd6ca9ddb92e` via de **primaire** Git-route naar READY deploy `6aecc8100190bb7c9e07b6f8`. Het feit dat de workflowstap `Deploy exact source through authorized Netlify transport` SUCCESS is, bewijst **niet** dat de back-up fallback werkelijk werd gebruikt; de log zegt `NETLIFY_NATIVE_GIT_PRIMARY_WAIT` en `No explicit Netlify deploy id: Git-linked production may already be current`.

**Originele bevoegdheidsprobe:** run #42083931842, GitHub main `93a4a455...`, inputs `deploy=false` en `authority_probe=true`, geeft `NETLIFY_BACKUP_AUTHORITY_HEALTH http=200 healthy=true error=none`, `deploymentRequired=false` en nul ongepubliceerde paden. Dit bewijst geautoriseerde OIDC/provider **read**, nooit een provider **write** of een bewezen fallback-writepad.

**Niet afsluiten:** incident https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4447 behoudt afzonderlijk `BACKUP_PROVIDER_EFFECT_DEPLOY_EVIDENCE_DUE`. Alleen een écht noodzakelijke, toegestane source-release die na een aangetoonde primaire failure via de bestaande OIDC-back-up schrijft, gevolgd door Netlify provider-deploy-ID, exact commit, published READY en onafhankelijk live `release.json`/browsertestbewijs, kan die status wijzigen. Een health 200, preview READY, geslaagde normale Git-deploy of artifact is onvoldoende. Bij ontbrekende rechten: status OPEN en bestaande eigenaar, nooit SSO/OIDC/CodeQL of writer-lease omzeilen.

Voor alle agents: controleer steeds eerst actuele `main`-SHA, huidige gepubliceerde Netlify-commit én bronapplicabiliteit; geef bewijs een eigen controletijdstip. Ook wanneer de vorige release echt PROVEN was, is iedere latere commit een nieuwe provenance-check. Regressie `tests/brain-netlify-git-deploy-first-v1.test.mjs`; incident #4447 en ONE BRAIN zijn leidend.

## 18 november 2026 — i18n provider-429 retry-explosie en origineel herstel

Fingerprint `netlify|production-i18n-translate|browser-recursive-429-burst|20261118-v1`; bestaande ouder #4215 / #4198, géén nieuwe vertaalagent of provider. Na native productie-deploy `6afd583c726cf176ada08779` registreerde Netlify in de nieuwe release 515 echte `/api/i18n-translate` 502-responses en 412 afgebroken 499-verzoeken in de gecontroleerde periode. Het bestaande veilige classificatieherstel via beschermde #6000 werkte: echte originele logs tonen `UPSTREAM_HTTP_REJECTION`, `upstream_status=429` (geen klantdata/ruwe upstreamtekst). De kernfout zit ook in `assets/js/i18n.js`: bij elk non-200 opnieuw hetzelfde vertaalbatch proberen, daarna recursief in vijf items knippen en daarna élke ontbrekende bron apart opnieuw sturen. De MutationObserver probeerde bovendien reeds statisch vertaalde Engelse publieke pagina's opnieuw bij de provider te vertalen.

**Verplicht:** dezelfde bestaande browser-runtime gebruiken, zonder neven-API/queue/scheduler. Stop bij 429/5xx/netwerkfout onmiddellijk de héle huidige vertaalcyclus; 5 minuten tab-lokale cooldown vóór een nieuwe normale trigger; geen batchsplits of individuele automatische herhalingen bij providerfalen. Behoud exact echte reeds beschikbare of statisch voorvertaalde content, URL-lokalisatie, tenant autorisatie, geen verzonnen EN en geen onzichtbare fallback. Op publieke `/en` met `data-bg-static-translated != false` blijft de statische pagina bron van waarheid; observeer navigatielinks maar stuur nieuwe DOM-mutaties niet alsnog door `/api/i18n-translate`. Het portaal behoudt dynamische verzoeken, maar faalt zichtbaar en begrensd. Clientversie expliciet cache-busten, regressietests incl. echte batch 43 strings met precies één HTTP502-call en daarna nul tijdens cooldown, 200 echte vertalingen, 429/netwerk, statische `/en` mutation skip.

**Vrijgave:** alleen protected exact-head Required+CodeQL, same-owner merge, werkelijk Netlify READY-commit, onafhankelijke nieuwe providerlog-volume/EN-functionaliteit en ONE BRAIN/Heartbeat effect. Statische GitHub blog-EN build heeft aparte originele `OPENAI_I18N_HTTP_429` billing/quota-blokkade: niet via deze front-endpatch groen verklaren, niet omzeilen, geen onbevoegde nieuwe betaalmiddelen. Bestaande blog/Instagram/LinkedIn executors actief houden en alleen eigen provider-proven targets terminal zetten.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## Hourly deploy evidence (27 December 2026)

- `_shared/delivery-evidence.mjs` compares the public `release.json` with the same file on `https://<deploy_id>--bedrijfsgeheugen.netlify.app`. A mismatch writes no observation.
- `latest_main_parity_proven: false` is not a fault by itself: changes without site impact do not deploy.
