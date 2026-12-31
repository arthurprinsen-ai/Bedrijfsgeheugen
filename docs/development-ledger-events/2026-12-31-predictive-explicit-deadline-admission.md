# Development ledger — predictive explicit deadline admission

- Date: 2026-12-31; original producer recovery [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).
- Root cause: expired explicit source deadline was reduced to a zero-day lead and the absolute date was omitted from public predictive context.
- Scope: existing predictive-engine and public-market adapter, one added historical/adversarial test, its learning record, this ledger and human change note. No new writer, scheduler, model call, source, table, historical forecast rewrite or authority change.
- Evaluation: existing tests unchanged; candidate 19/19 local Node tests, original implementation fails eight of ten new tests; exact type-stripped syntax and patch checks are local only. Native Required/CodeQL and provider preview plus production readback remain required. Status: NOT_YET_PROVEN.
- Follow-up: verify actual first natural predictive run, admitted source deadline scope and coverage/abstention, and receive original evidence-linked outcomes in the existing calibration owner. Avoid any new publication or inaccurately closed historical debt.
- Rollback: protected revert of this source-only scope; no production data deletion.
