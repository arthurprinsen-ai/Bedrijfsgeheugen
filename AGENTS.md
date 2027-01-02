**Eerste verplichte werkstap:** lees vóór iedere herstel- of statusactie `docs/brain/groen-draaiboek.md`. Houd deze verwijzing in de eerste 600 tekens van dit bestand.

# Regels voor elke agent

Dit bestand blijft onder 12.000 tekens; een test bewaakt dat. De eerdere regels en incidenten staan ongewijzigd in `docs/brain/agent-rules-archive-2026.md` en blijven gelden. Lees dat archief niet in zijn geheel. Zoek op het onderdeel dat je wijzigt:

`grep -n "^## .*<onderwerp>" docs/brain/agent-rules-archive-2026.md`

Een nieuwe les hoort bij de skill of test van het onderdeel, niet hier. Hier komt alleen iets bij dat voor elke agent geldt, en dan gaat er iets uit.

## Zo werk je samen

1. **Eén eigenaar per taak, van idee tot meting.** Andere agents leveren informatie en bouwen niet mee aan dezelfde taak.
2. **Elke agent werkt aan één taak tegelijk, alle agents tegelijk.** Taken staan in `powerhouse_agent_tasks_v1` (`brain_obligations`, type `AGENT_TASK`). De database weigert een tweede lopende taak per agent. `powerhouse_agent_work_v1` toont wie werkt en wie stilstaat.
3. **Lever compleet over.** De ontvanger mag niets hoeven aanvullen: doel, bewijs, volgende stap en wat er nog niet klopt.
4. **De ontvanger tekent af.** Een nieuwe rij in een tabel is aanbod, geen ontvangst.
5. **Een ander controleert.** Wie bouwde, sluit de taak niet. Sluiten vraagt live bewijs en een uitkomst.
6. **Niet gedaan is ook een einde.** Zet een vervallen taak op `CANCELLED` met de reden. Dat telt nooit als verzonden, gemeten of geleerd.

Lees voor werk aan agents of overdrachten `.agents/skills/powerhouse-agent-team/SKILL.md`.

## Wat je zelf beslist

Besluiten van Arthur: voer autonoom uit, vraag niet terug en merge zelf bij groene verplichte checks. Alle agents handelen zelfstandig én samen. Het commerciële doel is 100.000 bezoekers per maand en € 1 mln omzet per maand; dat is een ambitie en nooit een prognose of klantbelofte.

Stop en leg voor bij: kosten of betaalde capaciteit, secrets en rechten, inloggen bij een provider, onomkeerbaar verwijderen, juridisch of financieel bindende stappen, en berichten aan mensen zonder geldige toestemming.

## Wat nooit mag

- Een verplichte check, kwaliteitspoort, privacyregel of beveiliging verlagen of omzeilen.
- Een uitkomst, bron, klant, review, cijfer of goedkeuring verzinnen. Onbekend blijft onbekend en is geen nul.
- Direct naar `main` schrijven of force-pushen.
- Een tweede planner, wachtrij, schrijver of publisher bouwen naast een bestaande.
- Iets dubbel versturen. Lees bij twijfel eerst bij de provider terug.
- Sleutels, klantgegevens of vindplaatsen van open beveiligingspunten in deze publieke repo zetten.
- Via Make werken; dat is uitgefaseerd. Geen betaalde Vault-route (besluit 27 december 2026).

## Zo lever je een wijziging

1. Kijk naar open PR's en recente commits op hetzelfde onderdeel. Raak werk van een ander niet aan als dat jonger is dan een uur.
2. Draai `node tools/delivery-preflight.mjs shared --action "<wat je gaat doen>"` en lees de regel die blokkeert.
3. Werk vanaf actuele `main`, met een test die de fout vangt.
4. Voeg de sluitingsset toe: `brain/learning/`, `docs/changes/` en `docs/development-ledger-events/`. Controleer de PR-tekst met `node tools/delivery/pr-admission-preflight.mjs --body-file <bestand>`.
5. Merge bij groene `test`, `hygiene / admission` en CodeQL op de exacte head.
6. Lees productie terug. Een groene cron, merge of deploy bewijst alleen die stap.
7. Na een migratie: productie teruglezen, daarna de lock-regel in `supabase/migration-history.lock.json` in een eigen PR.

## Waar de regels per onderwerp staan

| Je raakt aan | Lees eerst |
|---|---|
| `portal-v2/` | `docs/brain/portaal-ux-norm.md` |
| Pagina's, links, metadata, sitemap | `.agents/skills/powerhouse-technical-seo/SKILL.md` |
| Blog, post of nieuwsbrief | `brain/content-publication-blocker-register.json` |
| Persoonlijke LinkedIn | `.agents/skills/personal-linkedin-life-only/SKILL.md` |
| Instagram en Mira | `.agents/skills/instagram-composio-publisher/SKILL.md` |
| Beveiliging of publieke databaseobjecten | `.agents/skills/powerhouse-security-trust-center/SKILL.md` |
| Connectors en gereedschap | `.agents/skills/powerhouse-toolchain-authority/SKILL.md` |
| Kosten en modellen | `config/brain-cost-policy.json` |
| Geaccepteerde site-inhoud | `site/accepted-baseline.json` |
| Leerlus, bewijs en omzet | `docs/brain/unified-brain-heartbeat-learning-revenue-contract-20261025.md` |
| Fouten registreren | `brain/policies/powerhouse-incident-register-and-self-fix-v1.json` |

Grote skills lees je niet in hun geheel. Zoek het hoofdstuk op dat bij je taak hoort.

## Melden

Rapporteer kort in het Nederlands: wat klaar is met bewijs, wat open staat en wie aan zet is. Code, namen en commentaar zijn Engels.
