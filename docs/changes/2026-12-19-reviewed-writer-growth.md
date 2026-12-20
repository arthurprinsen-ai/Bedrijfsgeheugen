# Onafhankelijke writercontrole en groeimetingen

Deze review onder #4661 behoudt de oorspronkelijke eigenaar, MAIN_SYNC en de gesloten V2-ingang. Beoordeel de twee voorgestelde migraties afzonderlijk op isolatie, rechten, gelijktijdigheid en herstel. De onafhankelijke uitgever, beschermde configuratie en providercontrole ontbreken nog. Houd een onzekere schrijfactie vast voor herstel door de oorspronkelijke eigenaar.

Voor #4198 en #4900 blijven de SERP-planner en de adviesproef in voorbereiding. Controleer de bestaande beoordelaar op controlled_only en verifieer de siteadapter, consent, holdout en echte uitkomsten voordat de oorspronkelijke beheerder een proef activeert. Er is geen budget vrijgegeven.

## 20 december 2026 — prijzen en gecontroleerde proeven

Volgens de door de eigenaar aangeleverde alleen-lezen productieobservatie selecteert intern.bg_experimenten_beoordelen() alle ACTIVE-proeven met meetpunt en onderdeel. De functie vergelijkt basislijn en tijdens zonder holdout. De voorgestelde databasecontrole houdt controlled_only buiten deze selectie en verhindert ook advies, winst, leer-ID en het verwijderen van het label. De bestaande voor/na-beoordelaar blijft voor andere proeven beschikbaar. Een conflicterende bestaande rij stopt de migratie.

De build vervangt de tabknoppen door #saas en #expertise. Alleen de gegenereerde Nederlandse pagina laadt de uitgeschakelde module. De browser kiest geen arm en maakt geen toewijzing. Een toekomstige, apart goedgekeurde koppeling met de eigenaar moet de unieke experiment_key en subject_key teruglezen en exposure en adviesklik idempotent bevestigen. Controleer intrekking, zichtbaarheid en de exacte Calendly-link. De holdout behoudt de oorspronkelijke pagina. Beide groepen moeten de hero zien voor exposure. De klikratio gebruikt alle toegewezen personen als noemer. Bevestigde boekingen, leads en betalingen blijven afzonderlijke uitkomsten. De beschrijvende telling mag geen winnaar, activatie of leerbewijs opleveren.

De lokale regressie replayControlledGuard gebruikt een geïsoleerde PGlite-database met synthetische rijen en de SQL uit deze migratie. De Chromium-controle gebruikte de gegenereerde pagina bij 390 en 1440 pixels breed, beide armen en uitsluitend lokale fixtures. Geen bezoekers of productiegegevens gebruikt.

### Upgrade van een bestaande preview

Versie 20261219180000 blijft identiek aan b04f880f0. De zelfstandige migratie 20261220091500 voegt de controle toe. Controleer na toepassing op public.social_experiments zowel pg_constraint.convalidated voor cro_controlled_proposal_only als pg_trigger.tgenabled voor bg_keep_controlled_scope. Een groen previewresultaat alleen bewijst de aanwezigheid van deze objecten niet.
