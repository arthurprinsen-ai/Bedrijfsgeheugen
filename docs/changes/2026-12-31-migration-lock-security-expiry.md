# Lock row for the existing security sweep expiry gate

Migration 20261231154500 (security_sweep_expiry_gate_v1, #6776) has been applied in production and independently read back. Append only its exact identity. No SQL or runtime change. Original lock obligation: engineering|migration-lock|security-sweep|20261226-v1 (#4198).
