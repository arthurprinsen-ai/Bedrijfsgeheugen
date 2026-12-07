# Gecombineerde Edge- en SQL-release volgt de bestaande Supabase-bewijspoorten

Parent: [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900). Gerelateerd: [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).

De oorspronkelijke helper labelde een exact SQL-migratiepad als onbekende runtime. In combinatie met Edge-code leidde dit tot een onterechte afhankelijkheid van de Netlify-productierelease. De minimale correctie hergebruikt de bestaande strikte migratieherkenning en houdt SQL als runtime met een eigen verplicht providerbewijs.

De oorspronkelijke terminale workflow blijft byte voor byte behouden. Edge-versie en hash, main-lineage, migratie-identiteiten, vereiste skillprojectie, duurzame `FULFILLED`-readback en writer-leasevrijgave blijven de bestaande voorwaarden. Website-, onbekende-runtime- en ongeldige migratiepaden behouden hun controles.

De bestaande regressie voert de echte workflow-shellstap en de originele duurzame-receiptpredicate uit met een echt canoniek migratiepad en verder lokale synthetische fixtures. De oorspronkelijke helper geeft drie aantoonbare regressiefouten; de kandidaat slaagt voor alle zeventien routingcases zonder skips. Geen provideractie of externe write is uitgevoerd door deze tests.

De oorspronkelijke bredere releasecontrole wees het aanvankelijke fictieve positieve SQL-pad af. Dat pad is vervangen door de bestaande canonieke migratie, zonder de scanner of migratie-inventaris te wijzigen. De twee oorspronkelijke referentie-integriteitscases zijn vervolgens uitgevoerd tegen alle test- en Brain-scriptbronnen en alle 909 echte SQL-migraties. Samen zijn negentien cases geslaagd, zonder skips. Deze controle blijft onderdeel van de bestaande releaseketen.

Machineleesbare preventieregel: `brain/learning/2026-12-07-terminal-supabase-combined-scope.json`. Technische toelichting: `docs/changes/2026-12-07-terminal-supabase-combined-scope.md`.

Status: lokale kandidaat; beschermde release en daadwerkelijke onafhankelijke terminale readback blijven vereist. Dit record claimt geen productieherstel of vrijgegeven lease.
