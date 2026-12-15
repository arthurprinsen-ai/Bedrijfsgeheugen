# Bronidentiteit en fouten behouden in de oorspronkelijke productie-audit

Onder [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198) herstelt deze kandidaat de bewijsverwerking van de bestaande `Canonical brand shell live readback`-workflow. De oorspronkelijke SEO-eigenaar blijft `agent-seo-content`, met onafhankelijke verificatie door `agent-reliability` en de bestaande beschermde releaseketen.

## Oorzaak

De runtime-identiteitsstap splitste een echte meerregelige Git-diff op letterlijk geschreven backslashtekens. Wanneer de eerste regel onder een governanceprefix viel, kon een latere runtimewijziging daardoor onterecht dezelfde vrijstelling krijgen. De productie-audit kon vervolgens een eerdere deployment accepteren.

Het SEO-rapport gebruikte daarnaast de commit van de checker als `release_sha`. De volledige desktopdekking kon een fout in een andere viewport verbergen, omdat die fouten buiten het rapport bleven. De productie-workflow bewaarde alleen de afzonderlijke visuele-regressiediagnostiek en niet het bestaande SEO-rapport.

## Wijziging

De oorspronkelijke shellstap splitst nu op echte LF- en CRLF-regelgrenzen en voert dezelfde bestaande Netlify-pathpolicy uit voor iedere wijziging. Alleen een bekende voorouder met uitsluitend toegestane governancewijzigingen blijft bruikbaar als runtimebasis.

Na succesvolle bestaande shell-, SEO-order- en endpointcontroles geeft de workflow de werkelijk gelezen productiecommit door aan de volledige browsersweep. De sweep leest de bestaande `bg-release-commit`-marker uit iedere geobserveerde route en viewport. `source_sha` benoemt de werkelijke Git-checkout van de checker, ook wanneer een herbruikbare workflow een andere kandidaat uitcheckt dan de triggercommit. Een ontbrekende checkoutidentiteit krijgt geen trigger-SHA als vervanging. `release_sha` krijgt alleen een waarde wanneer alle verwachte browserwaarnemingen dezelfde geldige, verwachte productiecommit tonen. Ontbrekende dekking, dubbele waarnemingen, ontbrekende markers en gemengde releases blijven expliciet onbewezen.

Het rapport behoudt de oorspronkelijke on-page-regels, score, waarschuwingen en grenzen. `on_page_status` beschrijft die begrensde regels; `browser_audit` bevat de volledige viewportdekking en fouten. Een mobiele fout kan daardoor naast volledige desktopdekking bestaan, terwijl de totale audit `BROWSER_AUDIT_FAILED` blijft. Previewdiagnostiek krijgt geen productie-identiteitsclaim.

Voor daadwerkelijk mislukte CLS-controles bewaart dezelfde scanner daarnaast begrensde publieke DOM- en fontcontext. De eerste beschikbare snapshot en de grootste layout-shift krijgen hun echte observatietijd en trigger. Maximaal tien attributiebronnen, vijf vaste elementen met begrensde tekst, twaalf unieke fontstates, acht fonttijdstippen en vierentwintig foutcases blijven in hetzelfde artifact terugleesbaar. Een te laat genomen beginsnapshot wordt niet als meting van vóór de verschuiving voorgesteld. Deze diagnostiek verandert de CLS-grens, routes, wachttijden, sitecode of uitkomst niet en claimt geen layoutherstel.

De bestaande attributietest `tests/brain-mobile-cls-attribution-20261022.test.mjs` bewaakt nu de werkelijke limiet van tien bronnen. De scanner behoudt de oorspronkelijke afzonderlijke failure-if met grens `0.100`; de bestaande navigatie- en headline-evidencetests blijven ongewijzigd. Deze bestaande test is het achtste kandidaatbestand en staat ook in het machineleesbare replaybereik.

De bestaande workflow bewaart het exacte `.artifacts/sitewide-seo-health-report.json` ook wanneer een latere controle faalt. Voor uitsluitend dit bestandspad staat `include-hidden-files` expliciet aan. De retentiefix is het juiste rapportpad; deze instelling is geen claim dat een expliciet bestandspad zonder die vlag altijd wordt uitgesloten. Het artifact bevat diagnostiek van openbare pagina's en bron-/release-identiteit; de upload omvat geen cookies, omgevingsvariabelen, browserprofielen of authenticatiegegevens. Er komt geen nieuwe uitvoerder, queue of planning.

De Git-readback bewaart een begrensde reden wanneer de checkoutidentiteit niet leesbaar is. Bij exact herkende Git-ownershipweigering binnen de werkelijke bestaande Actions-workspace mag één read-only commando diezelfde directory expliciet vertrouwen. Dit schrijft geen Git-configuratie, vertrouwt geen andere directory en neemt geen SHA uit de workflowomgeving over. Een echte Git-regressie reproduceert die weigering; de concrete historische containerexception was niet gelogd en wordt hiermee niet achteraf als bewezen oorzaak voorgesteld.

## Verificatie

De nieuwe regressie voert de daadwerkelijk gebruikte workflow-shellbody uit, inclusief de echte Netlify-pathpolicy. Alleen Git- en curl-I/O worden vervangen door lokale synthetische fixtures. De tests controleren governance-only en gemengde deltas met LF en CRLF, bekende voorouders, onvolledige commitidentiteiten en een mislukte Git-diff.

De rapporttests gebruiken de werkelijk aangeroepen rapportfunctie. Zij bewaken gescheiden checker-/productie-identiteit, een mobiele navigatiefout bij volledige desktopdekking, ontbrekende en gemengde markers, ontbrekende en dubbele browserwaarnemingen en behoud van onbekende externe metingen. Een lokale Git-fixture controleert dat een afwijkende workflowtrigger de echte checkoutidentiteit niet overschrijft. De uploadcontrole bewaakt het exacte rapportpad en de expliciete hidden-file-instelling.

```sh
node --test tests/brain-mobile-cls-attribution-20261022.test.mjs tests/brain-standalone-visibility-navigation-race-v1.test.mjs tests/brain-website-cls-headline-evidence-20261130.test.mjs tests/brain-canonical-seo-proof-identity-20261207.test.mjs tests/brain-sitewide-seo-health-score-20261112.test.mjs tests/brain-sitewide-seo-audit-intelligence-20261112.test.mjs
```

Lokaal resultaat: 46 geslaagd, geen mislukkingen en geen overgeslagen cases. Dit omvat de drie bestaande CLS-, navigatie- en headline-contracttests, een echte Git-ownershipweigering, een andere workspace, een andere Git-fout, ontbrekende repository en behoud van configuratie en bronidentiteit. De nieuwe regressie draait ook binnen de oorspronkelijke contractjob. Er is hiermee nog geen productie-audit uitgevoerd.

## Productieacceptatie

De kandidaat volgt de bestaande beschermde checks en releaseprocedure. Voer de oorspronkelijke audit pas uit op de uiteindelijke stabiele productie. Controleer daarna onafhankelijk de native workflow-uitkomst, de checkerbron, het echte artifact met zijn native digest, de werkelijk geaudite release en de bijbehorende deploymentidentiteit. Een mislukte audit, ontbrekend artifact of onvolledige identiteit blijft open.

Deze wijziging past de oorspronkelijke source-archive-consumer niet aan. Een browserrapport of on-page-score levert op zichzelf geen providerbewijs, verwerkt consumer-ACK, externe zoekmeting of volledige SEO-dekking. Een latere consumerkoppeling mag pas op authentieke, onafhankelijk gecontroleerde receipts steunen.

Rollback verloopt via een beschermde revert van deze kandidaat. De auditstatus blijft onbewezen tot de oorspronkelijke onafhankelijke controles opnieuw zijn voltooid.
