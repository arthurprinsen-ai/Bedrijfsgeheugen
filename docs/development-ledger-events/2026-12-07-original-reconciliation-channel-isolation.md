# Oorspronkelijke reconciler behoudt onafhankelijke kanaaloverdrachten

Parent: [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900). Gerelateerd: [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).

Deze kandidaat isoleert de exacte bestaande persoonlijke identiteitsweigering binnen haar eigen kanaaltransactie. De geweigerde verplichting blijft ongezond en onbekende fouten blijven doorwerken. De bestaande reconciler, identiteitspoort en service-only autorisatie blijven de oorspronkelijke uitvoerders.

De onafhankelijke review vond dat PL/pgSQL-tellers na subtransactierollback moesten worden hersteld. Die correctie en een regressie met synthetische fixtures zijn opgenomen. De tests controleren de oorspronkelijke rollback, behoud van onafhankelijke overdrachten, tellerherstel, onbekende exceptions, herhaalde migratie en ACL-behoud.

Machineleesbare preventieregel: `brain/learning/2026-12-07-original-reconciliation-channel-isolation.json`. Technische toelichting: `docs/changes/2026-12-07-original-reconciliation-channel-isolation.md`.

De code blijft een kandidaat tot de bestaande beschermde checks, oorspronkelijke native migratiepromotie en onafhankelijke functie/ACL-readback zijn voltooid. Productietoepassing wordt niet door deze wijzigingsregistratie geclaimd.
