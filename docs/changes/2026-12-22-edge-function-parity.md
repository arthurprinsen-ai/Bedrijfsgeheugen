# Edge function parity report and no-growth ratchet (engineering, daily innovation run)

- Gap: PR #6576 changed five public Edge functions. Four were redeployed on 2026-12-21 at 18:49Z; `commercial-lead-ingest` stayed on v8 (2026-09-06) because it is not declared in `supabase/config.toml`. The GitHub integration deploys declared functions only, and no check names the difference. This closes the readback gap of candidate `public-api-raw-diagnostics-persistence-v1`.
- Change: `tools/delivery/edge-function-parity-report.mjs` compares the provider function list, `supabase/functions/*` and the config.toml declarations. It names undeclared functions, provider-only functions (with their `verify_jwt`) and declarations without source. Read-only; an empty provider answer fails.
- Change: `commercial-lead-ingest` is declared with `verify_jwt = false` (the provider value; the function checks its own `x-bg-service-token` hash) so the next protected-main deploy ships the hardening.
- Ratchet: `tests/brain-edge-function-parity-report-20261222.test.mjs` fails when a new function directory is not declared; the debt list of 15 can only shrink.
- Baseline 2026-12-22: provider 126, Git 69, declared 53, undeclared 16 (15 after this change), provider-only 57 (35 public).
- Not done on purpose: the other 15 undeclared functions are not declared in bulk. Their source and production may have diverged (for example `bg-ga4-sync` is retired); each owner reviews drift first. The 57 provider-only functions have no source in Git; retiring them needs owner proof and is not done here.
- Use: save the provider function list as JSON, then `node tools/delivery/edge-function-parity-report.mjs functions.json`.
- Hypothesis and metric: `brain/learning/2026-12-22-edge-function-parity-v1.json`. Review 2027-01-05. No effect claimed; deploy of `commercial-lead-ingest` is proven only after provider readback.
- No scheduler, workflow or gate was added or changed.
