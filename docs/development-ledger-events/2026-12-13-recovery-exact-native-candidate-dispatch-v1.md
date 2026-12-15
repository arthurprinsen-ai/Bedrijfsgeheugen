# Delivery event: exact native candidate dispatch

Obligation: delivery|recovery-supervisor|exact-native-candidate-dispatch|20261213-v1

Original issue: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4661

Native examples: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48984924277 and https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48808407106.

Bounded source repair and regression tests in the existing Recovery Supervisor; no new writer, scheduler, lease, permission or bypass. Local pure-function replay: 17/17; exact-head protected CI, independent review and production readback remain required. No runtime completion asserted.
