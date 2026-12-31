# Lock row for the already applied security expiry gate

Migration `20261231154500` (`security_sweep_expiry_gate_v1`, [#6776](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6776)) was independently read back in production. Append only its identity. The ordered complete 969-row version/name history equals the native readback; existing rows and metadata are preserved. No new migration or runtime authority.
