# Growth DataHub content identity transport

The original event transport retains editorial identity at the top level, whereas the existing SQL event writer persists the payload and the learning export reads that payload. Mirror only the restricted public CMS and matching blog identities in the original normalized event payload, when the existing consent-derived medium and website channel are present. Do not copy arbitrary input payloads. Keep the original root, event identity, approvals, writer and paid-outcome authority intact.

The scoped tests reproduce the missing payload and verify the corrected shape, invalid identifiers, unattributed inputs and outcome separation. This is a prerequisite for attribution, not proof of a publication-to-revenue journey. The publication-reference and independent booking/order join remain separate stages under #4900.
