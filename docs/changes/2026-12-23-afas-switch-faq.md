# AFAS page: FAQ on switching software later

Fingerprint: `seo|afas-koppeling|erp-afas-change-intent-no-answer-on-owner-page|20261223-v1`.

## Signal
The growth plays score the subject erp_afas_change highest (0.83) with 83 waiting actions. The owner page `/afas-koppeling` answers "Moeten we AFAS vervangen?" but not the visitor who is considering a switch of package and wants to know whether to wait.

## Change
One FAQ item ("Kunnen we eerst koppelen en later van pakket wisselen?") on the existing owner page, mirrored in the FAQPage JSON-LD, plus English lines in `config/bg-static-i18n-en.d/afas-switch-faq-2026-12-23.json`. No new page, no new keyword, no competitor claims, sitewide CTA unchanged.

## Experiment
Hypothesis: answering the switch question lifts CTA clicks per human session on /afas-koppeling. Metric: primary CTA clicks per human session (is_robot=false). Review 2027-01-06; under 30 observations is no conclusion (NO_ACTION_EVIDENCE_INSUFFICIENT).

## Delivery note
The first PR body used an unsupported `Candidate-Type`; corrected to `implementation` (allowed values are in `config/powerhouse-delivery-hygiene-v1.json`).
